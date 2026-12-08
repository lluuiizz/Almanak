import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { BlocoNaoLiberado, ProgramaInvalido, validarPrograma, type NoPrograma } from "./arvore.js";
import { FASES_COM_SORTEIO } from "./catalogo.js";
import { exigirBlocosLiberados } from "./liberacao.js";
import { executar } from "./motor.js";
import { faseSorteada } from "./publicacao.js";
import {
  JOGADOR_LOCAL,
  type FaseRegistro,
  type Repositorio,
  type TentativaRegistro,
} from "./repositorio.js";
import type { Resultado, Tentativa } from "./tipos.js";

const LIMITE_CORPO = 1_000_000;
const SEMENTE_MAXIMA = 2_147_483_647;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class ErroHttp extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
    readonly codigo: string,
    readonly entrada?: unknown,
  ) {
    super(mensagem);
    this.name = "ErroHttp";
  }
}

interface ContextoRequisicao {
  metodo: string;
  caminho: string;
  entrada: unknown;
}

export function criarServidor(repo: Repositorio): Server {
  return createServer((req, res) => {
    void atender(repo, req, res);
  });
}

async function atender(repo: Repositorio, req: IncomingMessage, res: ServerResponse): Promise<void> {
  const ctx: ContextoRequisicao = {
    metodo: req.method ?? "GET",
    caminho: req.url ?? "/",
    entrada: null,
  };

  try {
    if (ctx.metodo === "POST" || ctx.metodo === "PUT" || ctx.metodo === "PATCH") {
      ctx.entrada = await lerJson(req);
    }
    if (ctx.metodo === "OPTIONS") {
      responder(ctx, res, 204, null);
      return;
    }
    await rotear(repo, ctx, res);
  } catch (erro) {
    if (erro instanceof ProgramaInvalido) {
      responder(ctx, res, 422, { erro: erro.codigo, mensagem: erro.message });
      return;
    }
    if (erro instanceof BlocoNaoLiberado) {
      responder(ctx, res, 422, { erro: erro.codigo, mensagem: erro.message });
      return;
    }
    if (erro instanceof ErroHttp) {
      if (erro.entrada !== undefined) {
        ctx.entrada = erro.entrada;
      }
      responder(ctx, res, erro.status, { erro: erro.codigo, mensagem: erro.message });
      return;
    }
    console.error(erro);
    responder(ctx, res, 500, { erro: "erro_interno", mensagem: "falha ao processar a requisição" });
  }
}

async function rotear(repo: Repositorio, ctx: ContextoRequisicao, res: ServerResponse): Promise<void> {
  const url = new URL(ctx.caminho, "http://localhost");
  const partes = url.pathname.split("/").filter(Boolean);
  const metodo = ctx.metodo;

  if (metodo === "GET" && partes.length === 1 && partes[0] === "saude") {
    responder(ctx, res, 200, { status: "ok" });
    return;
  }

  if (metodo === "GET" && partes.length === 1 && partes[0] === "fases") {
    const fases = await repo.listarFases();
    responder(ctx, res, 200, { fases: fases.map(corpoFase) });
    return;
  }

  if (metodo === "GET" && partes.length === 2 && partes[0] === "fases") {
    const fase = await repo.buscarFase(decodeURIComponent(partes[1]));
    if (!fase) {
      throw new ErroHttp(404, "fase não encontrada", "nao_encontrado");
    }
    responder(ctx, res, 200, corpoFase(fase));
    return;
  }

  if (metodo === "POST" && partes.length === 3 && partes[0] === "fases" && partes[2] === "tentativas") {
    const fase = await repo.buscarFase(decodeURIComponent(partes[1]));
    if (!fase) {
      throw new ErroHttp(404, "fase não encontrada", "nao_encontrado");
    }
    const semente = lerSemente(ctx.entrada);
    const tentativa = await repo.abrirTentativa(faseSorteada(fase, semente), JOGADOR_LOCAL, semente);
    responder(ctx, res, 201, corpoTentativa(tentativa));
    return;
  }

  if (metodo === "GET" && partes.length === 2 && partes[0] === "tentativas") {
    const tentativa = await buscarTentativa(repo, partes[1]);
    responder(ctx, res, 200, corpoTentativa(tentativa));
    return;
  }

  if (metodo === "POST" && partes.length === 3 && partes[0] === "tentativas" && partes[2] === "execucoes") {
    const tentativa = await buscarTentativa(repo, partes[1]);
    const programaInformado = objeto(ctx.entrada).programa;
    const execucao = await executarPrograma(repo, tentativa, programaInformado);
    responder(ctx, res, 201, execucao);
    return;
  }

  if (metodo === "GET" && partes.length === 3 && partes[0] === "jogadores" && partes[2] === "progresso") {
    if (!UUID.test(partes[1])) {
      throw new ErroHttp(404, "jogador não encontrado", "nao_encontrado");
    }
    const progresso = await repo.buscarProgresso(partes[1]);
    if (!progresso) {
      throw new ErroHttp(404, "jogador não encontrado", "nao_encontrado");
    }
    responder(ctx, res, 200, progresso);
    return;
  }

  if (
    (metodo === "POST" || metodo === "PUT") &&
    partes.length === 3 &&
    partes[0] === "jogadores" &&
    partes[2] === "talento"
  ) {
    if (!UUID.test(partes[1])) {
      throw new ErroHttp(404, "jogador não encontrado", "nao_encontrado");
    }
    const talento = objeto(ctx.entrada).talento;
    if (typeof talento !== "string" || talento.trim().length === 0) {
      throw new ErroHttp(422, "talento inválido", "talento_invalido");
    }
    const resultado = await repo.escolherTalento(partes[1], talento.trim());
    if (resultado === "jogador_nao_encontrado") {
      throw new ErroHttp(404, "jogador não encontrado", "nao_encontrado");
    }
    if (resultado === "talento_invalido") {
      throw new ErroHttp(422, "talento desconhecido", "talento_invalido");
    }
    if (resultado === "talento_ja_escolhido") {
      throw new ErroHttp(409, "talento já escolhido para este jogador", "talento_ja_escolhido");
    }
    const progresso = await repo.buscarProgresso(partes[1]);
    responder(ctx, res, 200, progresso);
    return;
  }

  throw new ErroHttp(404, "rota não encontrada", "nao_encontrado");
}

async function executarPrograma(
  repo: Repositorio,
  tentativa: TentativaRegistro,
  programaInformado: unknown,
): Promise<Resultado & { id: string }> {
  const programa = exigirBlocosLiberados(validarPrograma(programaInformado), tentativa.blocosLiberados);
  const progresso = await repo.buscarProgresso(tentativa.jogadorId);
  const resultado = executar(paraMotor(tentativa, programa, progresso?.talento ?? null));
  const id = await repo.registrarExecucao(tentativa, resultado);
  if (resultado.veredito === "vitoria") {
    const passos = resultado.eventos.filter((evento) => evento.tipo === "acao").length;
    await repo.concluirFase(tentativa.jogadorId, tentativa.faseId, passos);
  }
  return { id, ...resultado };
}

function lerSemente(entrada: unknown): number {
  const semente = entrada && typeof entrada === "object" ? (entrada as Record<string, unknown>).semente : undefined;
  if (semente === undefined || semente === null) {
    return 1;
  }
  if (typeof semente !== "number" || !Number.isInteger(semente) || semente < 1 || semente > SEMENTE_MAXIMA) {
    throw new ErroHttp(422, "semente inválida", "semente_invalida");
  }
  return semente;
}

function paraMotor(tentativa: TentativaRegistro, programa: NoPrograma[], talento: string | null): Tentativa {
  return {
    semente: tentativa.semente,
    faseId: tentativa.faseId,
    largura: tentativa.largura,
    altura: tentativa.altura,
    casas: tentativa.casas.map((casa) => ({ ...casa })),
    inicio: {
      ...tentativa.inicio,
      posicao: { ...tentativa.inicio.posicao },
      alforje: [...tentativa.inicio.alforje],
    },
    limiteDePassos: tentativa.limiteDePassos,
    programa,
    talento,
  };
}

async function buscarTentativa(repo: Repositorio, id: string): Promise<TentativaRegistro> {
  if (!UUID.test(id)) {
    throw new ErroHttp(404, "tentativa não encontrada", "nao_encontrado");
  }
  const tentativa = await repo.buscarTentativa(id);
  if (!tentativa) {
    throw new ErroHttp(404, "tentativa não encontrada", "nao_encontrado");
  }
  return tentativa;
}

function corpoFase(fase: FaseRegistro) {
  return {
    id: fase.id,
    ordem: fase.ordem,
    nome: fase.nome,
    conceito: fase.conceito,
    descricao: fase.descricao,
    enunciado: fase.enunciado,
    dica: fase.dica ?? null,
    largura: fase.largura,
    altura: fase.altura,
    limiteDePassos: fase.limiteDePassos,
    temNeblina: fase.temNeblina,
    condicaoDeVitoria: fase.condicaoDeVitoria,
    inicio: fase.inicio,
    casas: fase.casas,
    blocosLiberados: fase.blocosLiberados,
    temSorteio: FASES_COM_SORTEIO.has(fase.id),
  };
}

function corpoTentativa(tentativa: TentativaRegistro) {
  return {
    id: tentativa.id,
    faseId: tentativa.faseId,
    jogadorId: tentativa.jogadorId,
    semente: tentativa.semente,
    temNeblina: tentativa.temNeblina,
    blocosLiberados: tentativa.blocosLiberados,
    programaAtual: tentativa.programaAtual,
    estadoInicial: {
      largura: tentativa.largura,
      altura: tentativa.altura,
      casas: tentativa.casas,
      personagem: tentativa.inicio,
      limiteDePassos: tentativa.limiteDePassos,
      temNeblina: tentativa.temNeblina,
    },
  };
}

function objeto(entrada: unknown): Record<string, unknown> {
  if (!entrada || typeof entrada !== "object" || Array.isArray(entrada)) {
    throw new ErroHttp(400, "corpo json inválido", "json_invalido");
  }
  return entrada as Record<string, unknown>;
}

async function lerJson(req: IncomingMessage): Promise<unknown> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const pedaco of req) {
    const buffer = Buffer.isBuffer(pedaco) ? pedaco : Buffer.from(pedaco);
    total += buffer.length;
    if (total > LIMITE_CORPO) {
      throw new ErroHttp(413, "corpo grande demais", "corpo_grande");
    }
    pedacos.push(buffer);
  }
  const texto = Buffer.concat(pedacos).toString("utf8").trim();
  if (texto.length === 0) {
    return {};
  }
  try {
    return JSON.parse(texto) as unknown;
  } catch {
    throw new ErroHttp(400, "json inválido", "json_invalido", texto);
  }
}

function responder(ctx: ContextoRequisicao, res: ServerResponse, status: number, corpo: unknown): void {
  const cabecalhos: Record<string, string> = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
  if (corpo === null) {
    res.writeHead(status, cabecalhos);
    res.end();
  } else {
    const json = JSON.stringify(corpo);
    res.writeHead(status, {
      ...cabecalhos,
      "Content-Type": "application/json; charset=utf-8",
      "Content-Length": String(Buffer.byteLength(json)),
    });
    res.end(json);
  }
  registrar(ctx, status, corpo);
}

function registrar(ctx: ContextoRequisicao, status: number, corpo: unknown): void {
  const entrada = ctx.metodo === "POST" || ctx.metodo === "PUT" || ctx.metodo === "PATCH" ? ctx.entrada : null;
  process.stdout.write(
    `--> ${ctx.metodo} ${ctx.caminho}\nentrada: ${JSON.stringify(entrada)}\n<-- ${status}\nresposta: ${JSON.stringify(corpo)}\n`,
  );
}
