import { aplicarAcao } from "./acoes.js";
import { ProgramaInvalido, type NoPrograma } from "./arvore.js";
import { avaliar, exigirAvaliavel, type Restricoes } from "./expressoes.js";
import { copiarMundo } from "./grade.js";
import { clonarPersonagem } from "./personagem.js";
import type {
  Aviso,
  Bloco,
  Caminho,
  Evento,
  Mundo,
  Personagem,
  RamoEscolhido,
  Resultado,
  SituacaoDoLaco,
  Tentativa,
  Veredito,
} from "./tipos.js";

type NoSe = Extract<NoPrograma, { tipo: "se" }>;
type NoEnquanto = Extract<NoPrograma, { tipo: "enquanto" }>;
type NoRepetir = Extract<NoPrograma, { tipo: "repetir" }>;
type NoChamar = Extract<NoPrograma, { tipo: "chamar" }>;
type NoParaCada = Extract<NoPrograma, { tipo: "para_cada" }>;

interface Rotina {
  indice: number;
  corpo: NoPrograma[];
}

interface Validacao extends Restricoes {
  readonly rotinas: ReadonlyMap<string, Rotina>;
}

const PROFUNDIDADE_MAXIMA_DE_CHAMADAS = 64;

/** Decisões não gastam passo: sem este teto, `repetir` com corpo vazio geraria eventos sem fim. */
const MAXIMO_DE_EVENTOS = 1000;

interface Execucao {
  readonly tentativa: Tentativa;
  readonly eventos: Evento[];
  readonly personagem: Personagem;
  readonly mundo: Mundo;
  readonly rotinas: ReadonlyMap<string, Rotina>;
  readonly talento: string | null;
  itemDaVez?: string;
  profundidade: number;
  passos: number;
  fim: Veredito | null;
  aviso?: Aviso;
}

interface Escolha {
  ramo: RamoEscolhido;
  corpo: NoPrograma[];
  caminho: Caminho;
}

export function executar(tentativa: Tentativa): Resultado {
  const talento = tentativa.talento ?? null;
  const rotinas = coletarRotinas(tentativa.programa);
  exigirExecutavel(tentativa.programa, { talento, dentroDeParaCada: false, rotinas }, true);

  const execucao: Execucao = {
    tentativa,
    eventos: [],
    personagem: clonarPersonagem(tentativa.inicio),
    mundo: copiarMundo(tentativa),
    rotinas,
    talento,
    profundidade: 0,
    passos: 0,
    fim: null,
  };
  executarLista(execucao, tentativa.programa, []);

  const veredito = execucao.fim ?? "sem_vitoria";
  const falhou = veredito !== "sem_vitoria" && veredito !== "vitoria";
  return {
    eventos: execucao.eventos,
    veredito,
    personagem: clonarPersonagem(falhou ? tentativa.inicio : execucao.personagem),
    programa: tentativa.programa,
    ...(execucao.aviso ? { aviso: execucao.aviso } : {}),
  };
}

function coletarRotinas(programa: NoPrograma[]): Map<string, Rotina> {
  const rotinas = new Map<string, Rotina>();
  for (const [indice, no] of programa.entries()) {
    if (no.tipo !== "rotina") {
      continue;
    }
    if (rotinas.has(no.nome)) {
      throw new ProgramaInvalido(`rotina repetida: ${no.nome}`);
    }
    rotinas.set(no.nome, { indice, corpo: no.corpo });
  }
  return rotinas;
}

function exigirExecutavel(nos: NoPrograma[], validacao: Validacao, naFolhaPrincipal = false): void {
  for (const no of nos) {
    switch (no.tipo) {
      case "mover":
      case "virar":
      case "avancar":
      case "recuar":
      case "atacar":
      case "pegar":
        break;
      case "usar":
      case "equipar":
        if (no.item === undefined && !validacao.dentroDeParaCada) {
          throw new ProgramaInvalido("item da vez fora de um para cada");
        }
        break;
      case "se":
        exigirAvaliavel(no.pergunta, validacao);
        exigirExecutavel(no.entao, validacao);
        for (const ramo of no.senaoSe ?? []) {
          exigirAvaliavel(ramo.pergunta, validacao);
          exigirExecutavel(ramo.entao, validacao);
        }
        exigirExecutavel(no.senao ?? [], validacao);
        break;
      case "enquanto":
        exigirAvaliavel(no.pergunta, validacao);
        exigirExecutavel(no.corpo, validacao);
        break;
      case "repetir":
        exigirExecutavel(no.corpo, validacao);
        break;
      case "para_cada":
        exigirExecutavel(no.corpo, { ...validacao, dentroDeParaCada: true });
        break;
      case "rotina":
        if (!naFolhaPrincipal) {
          throw new ProgramaInvalido("rotina só pode ser definida na folha principal");
        }
        exigirExecutavel(no.corpo, { ...validacao, dentroDeParaCada: false });
        break;
      case "chamar":
        if (!validacao.rotinas.has(no.nome)) {
          throw new ProgramaInvalido(`rotina desconhecida: ${no.nome}`);
        }
        break;
      default:
        throw new ProgramaInvalido(`o motor ainda não executa ${no.tipo}`);
    }
  }
}

function executarLista(execucao: Execucao, nos: NoPrograma[], caminho: Caminho): void {
  for (const [indice, no] of nos.entries()) {
    if (execucao.fim) {
      return;
    }
    executarNo(execucao, no, [...caminho, indice]);
  }
}

function executarNo(execucao: Execucao, no: NoPrograma, caminho: Caminho): void {
  switch (no.tipo) {
    case "mover":
    case "virar":
    case "avancar":
    case "recuar":
    case "atacar":
    case "pegar":
    case "usar":
    case "equipar":
      executarAcao(execucao, no, caminho);
      return;
    case "se":
      executarSe(execucao, no, caminho);
      return;
    case "enquanto":
      executarEnquanto(execucao, no, caminho);
      return;
    case "repetir":
      executarRepetir(execucao, no, caminho);
      return;
    case "para_cada":
      executarParaCada(execucao, no, caminho);
      return;
    case "rotina":
      return;
    case "chamar":
      executarChamada(execucao, no, caminho);
      return;
    default:
      throw new ProgramaInvalido(`o motor ainda não executa ${no.tipo}`);
  }
}

function executarAcao(execucao: Execucao, bloco: Bloco, caminho: Caminho): void {
  const interrupcao = interrupcaoAntesDoPasso(execucao);
  if (interrupcao) {
    registrarAcao(execucao, caminho, bloco, interrupcao);
    return;
  }

  execucao.passos += 1;
  const veredito = aplicarAcao(bloco, execucao) ?? (execucao.personagem.vida <= 0 ? "vida_zerada" : "sem_vitoria");
  registrarAcao(execucao, caminho, bloco, veredito);
}

function executarSe(execucao: Execucao, no: NoSe, caminho: Caminho): void {
  const escolha = escolherRamo(execucao, no);
  registrarRamo(execucao, caminho, no, escolha.ramo);
  executarLista(execucao, escolha.corpo, [...caminho, ...escolha.caminho]);
}

function executarEnquanto(execucao: Execucao, no: NoEnquanto, caminho: Caminho): void {
  for (let volta = 1; ; volta += 1) {
    if (!avaliar(no.pergunta, execucao)) {
      registrarLaco(execucao, caminho, no, volta, "terminou");
      return;
    }

    registrarLaco(execucao, caminho, no, volta, "recomecou");
    const passosAntes = execucao.passos;
    executarLista(execucao, no.corpo, [...caminho, "corpo"]);

    if (execucao.fim === "limite_de_passos") {
      execucao.aviso = "repeticao_sem_fim";
    }
    if (execucao.fim) {
      return;
    }
    if (execucao.passos === passosAntes) {
      execucao.aviso = "repeticao_sem_fim";
      registrarLaco(execucao, caminho, no, volta, "interrompido", "limite_de_passos");
      return;
    }
  }
}

function executarRepetir(execucao: Execucao, no: NoRepetir, caminho: Caminho): void {
  for (let volta = 1; volta <= no.vezes; volta += 1) {
    registrarLaco(execucao, caminho, no, volta, "recomecou");
    executarLista(execucao, no.corpo, [...caminho, "corpo"]);
    if (execucao.fim) {
      return;
    }
  }
  registrarLaco(execucao, caminho, no, no.vezes + 1, "terminou");
}

function executarParaCada(execucao: Execucao, no: NoParaCada, caminho: Caminho): void {
  const itens = [...execucao.personagem.alforje];
  const anterior = execucao.itemDaVez;

  for (const [indice, item] of itens.entries()) {
    execucao.itemDaVez = item;
    registrarLaco(execucao, caminho, no, indice + 1, "recomecou");
    executarLista(execucao, no.corpo, [...caminho, "corpo"]);
    execucao.itemDaVez = anterior;
    if (execucao.fim) {
      return;
    }
  }
  registrarLaco(execucao, caminho, no, itens.length + 1, "terminou");
}

function executarChamada(execucao: Execucao, no: NoChamar, caminho: Caminho): void {
  if (execucao.profundidade >= PROFUNDIDADE_MAXIMA_DE_CHAMADAS) {
    execucao.aviso = "repeticao_sem_fim";
    registrarChamada(execucao, caminho, no, "limite_de_passos");
    return;
  }

  const rotina = execucao.rotinas.get(no.nome);
  if (!rotina) {
    throw new ProgramaInvalido(`rotina desconhecida: ${no.nome}`);
  }
  registrarChamada(execucao, caminho, no, "sem_vitoria");
  execucao.profundidade += 1;
  executarLista(execucao, rotina.corpo, [rotina.indice, "corpo"]);
  execucao.profundidade -= 1;
}

function escolherRamo(execucao: Execucao, no: NoSe): Escolha {
  if (avaliar(no.pergunta, execucao)) {
    return { ramo: { tipo: "entao" }, corpo: no.entao, caminho: ["entao"] };
  }

  for (const [indice, ramo] of (no.senaoSe ?? []).entries()) {
    if (avaliar(ramo.pergunta, execucao)) {
      return { ramo: { tipo: "senaoSe", indice }, corpo: ramo.entao, caminho: ["senaoSe", indice, "entao"] };
    }
  }

  if (no.senao) {
    return { ramo: { tipo: "senao" }, corpo: no.senao, caminho: ["senao"] };
  }

  return { ramo: { tipo: "nenhum" }, corpo: [], caminho: [] };
}

function interrupcaoAntesDoPasso(execucao: Execucao): Veredito | null {
  if (execucao.personagem.vida <= 0) {
    return "vida_zerada";
  }
  if (execucao.passos >= execucao.tentativa.limiteDePassos) {
    return "limite_de_passos";
  }
  return null;
}

function registrarAcao(execucao: Execucao, caminho: Caminho, bloco: Bloco, veredito: Veredito): void {
  registrar(execucao, { tipo: "acao", caminho, bloco, personagem: clonarPersonagem(execucao.personagem), veredito });
}

function registrarRamo(execucao: Execucao, caminho: Caminho, no: NoSe, ramo: RamoEscolhido): void {
  registrar(execucao, {
    tipo: "ramo",
    caminho,
    bloco: no,
    ramo,
    personagem: clonarPersonagem(execucao.personagem),
    veredito: "sem_vitoria",
  });
}

function registrarLaco(
  execucao: Execucao,
  caminho: Caminho,
  no: NoPrograma,
  volta: number,
  situacao: SituacaoDoLaco,
  veredito: Veredito = "sem_vitoria",
): void {
  registrar(execucao, {
    tipo: "laco",
    caminho,
    bloco: no,
    volta,
    situacao,
    personagem: clonarPersonagem(execucao.personagem),
    veredito,
  });
}

function registrarChamada(execucao: Execucao, caminho: Caminho, no: NoChamar, veredito: Veredito): void {
  registrar(execucao, {
    tipo: "chamada",
    caminho,
    bloco: no,
    rotina: no.nome,
    personagem: clonarPersonagem(execucao.personagem),
    veredito,
  });
}

function registrar(execucao: Execucao, evento: Evento): void {
  const estourou = evento.veredito === "sem_vitoria" && execucao.eventos.length + 1 >= MAXIMO_DE_EVENTOS;
  if (estourou) {
    execucao.aviso = "repeticao_sem_fim";
  }
  const veredito = estourou ? "limite_de_passos" : evento.veredito;
  execucao.eventos.push({ ...evento, veredito });
  if (veredito !== "sem_vitoria") {
    execucao.fim = veredito;
  }
}
