import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import type { NoPrograma } from "./arvore.js";
import { IDS_DO_CATALOGO, faseDoCatalogo, fichaDaFase } from "./catalogo.js";
import type { BlocoLiberado, Casa, Personagem, Resultado } from "./tipos.js";

export const JOGADOR_LOCAL = "00000000-0000-0000-0000-000000000001";

export interface FaseRegistro {
  id: string;
  ordem: number;
  nome: string;
  conceito: string;
  descricao: string | null;
  enunciado?: string;
  dica?: string;
  temNeblina?: boolean;
  largura: number;
  altura: number;
  limiteDePassos: number;
  condicaoDeVitoria: string;
  inicio: Personagem;
  casas: Casa[];
  blocosLiberados: BlocoLiberado[];
}

/** Semente das fichas do catálogo. Cada tentativa sorteia a sua. */
export const SEMENTE_DO_CATALOGO = 1;

export type EscolhaDeTalento = "escolhido" | "ja_escolhido" | "jogador_inexistente";

export interface TentativaRegistro {
  id: string;
  jogadorId: string;
  faseId: string;
  semente: number;
  largura: number;
  altura: number;
  limiteDePassos: number;
  inicio: Personagem;
  casas: Casa[];
  temNeblina: boolean;
  programaAtual: NoPrograma[];
  blocosLiberados: BlocoLiberado[];
}

export interface ProgressoRegistro {
  fasesConcluidas: string[];
  talento: string | null;
}

export interface Repositorio {
  listarFases(): Promise<FaseRegistro[]>;
  buscarFase(id: string, semente?: number): Promise<FaseRegistro | null>;
  abrirTentativa(fase: FaseRegistro, jogadorId: string, semente: number): Promise<TentativaRegistro>;
  buscarTentativa(id: string): Promise<TentativaRegistro | null>;
  registrarExecucao(tentativa: TentativaRegistro, resultado: Resultado): Promise<string>;
  concluirFase(jogadorId: string, faseId: string, passos: number): Promise<void>;
  buscarProgresso(jogadorId: string): Promise<ProgressoRegistro | null>;
  escolherTalento(jogadorId: string, talento: string): Promise<EscolhaDeTalento>;
}

interface TentativaRow {
  id: string;
  jogador_id: string;
  fase_id: string;
  semente: number;
  largura: number;
  altura: number;
  limite_de_passos: number;
  inicio_personagem: Personagem;
  casas: Casa[];
  tem_neblina: boolean;
  programa_atual: NoPrograma[];
  blocos_liberados: BlocoLiberado[];
}

export function criarRepositorioPg(pool: Pool): Repositorio {
  return {
    async listarFases() {
      return fasesDoCatalogo();
    },

    async buscarFase(id, semente = SEMENTE_DO_CATALOGO) {
      return buscarNoCatalogo(id, semente);
    },

    async abrirTentativa(fase, jogadorId, semente) {
      const resultado = await pool.query<{ id: string }>(
        `INSERT INTO tentativas (
           jogador_id, fase_id, semente, largura, altura, limite_de_passos,
           inicio_personagem, casas, programa_atual
         ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, '[]'::jsonb)
         RETURNING id`,
        [
          jogadorId,
          fase.id,
          semente,
          fase.largura,
          fase.altura,
          fase.limiteDePassos,
          JSON.stringify(fase.inicio),
          JSON.stringify(fase.casas),
        ],
      );
      const id = resultado.rows[0].id;
      const tentativa = await this.buscarTentativa(id);
      if (!tentativa) {
        throw new Error("tentativa não encontrada depois da abertura");
      }
      return tentativa;
    },

    async buscarTentativa(id) {
      const resultado = await pool.query<TentativaRow>(
        `SELECT t.id, t.jogador_id, t.fase_id, t.semente, t.largura, t.altura,
                t.limite_de_passos, t.inicio_personagem, t.casas, t.programa_atual,
                f.tem_neblina, f.blocos_liberados
         FROM tentativas t
         JOIN fases f ON f.id = t.fase_id
         WHERE t.id = $1`,
        [id],
      );
      const row = resultado.rows[0];
      return row ? mapearTentativa(row) : null;
    },

    async registrarExecucao(tentativa, resultadoExecucao) {
      const cliente = await pool.connect();
      try {
        await cliente.query("BEGIN");
        const inserida = await cliente.query<{ id: string }>(
          `INSERT INTO execucoes (
             tentativa_id, programa, veredito, passos_executados, eventos, personagem_final
           ) VALUES ($1, $2::jsonb, $3, $4, $5::jsonb, $6::jsonb)
           RETURNING id`,
          [
            tentativa.id,
            JSON.stringify(resultadoExecucao.programa),
            resultadoExecucao.veredito,
            contarPassos(resultadoExecucao),
            JSON.stringify(resultadoExecucao.eventos),
            JSON.stringify(resultadoExecucao.personagem),
          ],
        );
        await cliente.query(
          `UPDATE tentativas
           SET programa_atual = $2::jsonb, atualizada_em = NOW()
           WHERE id = $1`,
          [tentativa.id, JSON.stringify(resultadoExecucao.programa)],
        );
        await cliente.query("COMMIT");
        return inserida.rows[0].id;
      } catch (erro) {
        await cliente.query("ROLLBACK");
        throw erro;
      } finally {
        cliente.release();
      }
    },

    async concluirFase(jogadorId, faseId, passos) {
      await pool.query(
        `INSERT INTO progresso_fases (jogador_id, fase_id, menor_passos)
         VALUES ($1, $2, $3)
         ON CONFLICT (jogador_id, fase_id) DO UPDATE
         SET menor_passos = LEAST(
           COALESCE(progresso_fases.menor_passos, EXCLUDED.menor_passos),
           EXCLUDED.menor_passos
         )`,
        [jogadorId, faseId, passos],
      );
    },

    async buscarProgresso(jogadorId) {
      const jogador = await pool.query<{ talento_id: string | null }>(
        `SELECT talento_id FROM jogadores WHERE id = $1`,
        [jogadorId],
      );
      if (jogador.rows.length === 0) {
        return null;
      }
      const fases = await pool.query<{ fase_id: string }>(
        `SELECT fase_id
         FROM progresso_fases
         WHERE jogador_id = $1
         ORDER BY concluida_em`,
        [jogadorId],
      );
      return {
        fasesConcluidas: fases.rows.map((row) => row.fase_id),
        talento: jogador.rows[0].talento_id,
      };
    },

    async escolherTalento(jogadorId, talento) {
      const alterado = await pool.query(
        `UPDATE jogadores
         SET talento_id = $2, atualizado_em = NOW()
         WHERE id = $1 AND talento_id IS NULL`,
        [jogadorId, talento],
      );
      if (alterado.rowCount === 1) {
        return "escolhido";
      }
      const jogador = await pool.query(`SELECT 1 FROM jogadores WHERE id = $1`, [jogadorId]);
      return jogador.rowCount === 1 ? "ja_escolhido" : "jogador_inexistente";
    },
  };
}

/**
 * Grava em `fases` o catálogo do código, de que dependem as chaves estrangeiras.
 * Roda na subida da API, para valer também num volume criado só com a fase 1.
 */
export async function sincronizarCatalogo(pool: Pool): Promise<void> {
  for (const fase of fasesDoCatalogo()) {
    await pool.query(
      `INSERT INTO fases (
         id, ordem, nome, conceito, descricao, largura, altura, limite_de_passos,
         tem_neblina, condicao_de_vitoria, inicio_personagem, casas_base, blocos_liberados
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12::jsonb, $13::jsonb)
       ON CONFLICT (id) DO UPDATE SET
         ordem = EXCLUDED.ordem,
         nome = EXCLUDED.nome,
         conceito = EXCLUDED.conceito,
         descricao = EXCLUDED.descricao,
         largura = EXCLUDED.largura,
         altura = EXCLUDED.altura,
         limite_de_passos = EXCLUDED.limite_de_passos,
         tem_neblina = EXCLUDED.tem_neblina,
         condicao_de_vitoria = EXCLUDED.condicao_de_vitoria,
         inicio_personagem = EXCLUDED.inicio_personagem,
         casas_base = EXCLUDED.casas_base,
         blocos_liberados = EXCLUDED.blocos_liberados`,
      [
        fase.id,
        fase.ordem,
        fase.nome,
        fase.conceito,
        fase.descricao,
        fase.largura,
        fase.altura,
        fase.limiteDePassos,
        fase.temNeblina ?? false,
        fase.condicaoDeVitoria,
        JSON.stringify(fase.inicio),
        JSON.stringify(fase.casas),
        JSON.stringify(fase.blocosLiberados),
      ],
    );
  }
}

export function criarRepositorioMemoria(opcoes?: { talento?: string | null }): RepositorioMemoria {
  const tentativas: TentativaRegistro[] = [];
  const execucoes: { id: string; tentativaId: string; resultado: Resultado }[] = [];
  const concluidas: { jogadorId: string; faseId: string; passos: number }[] = [];
  let talento = opcoes?.talento ?? null;

  const repo: RepositorioMemoria = {
    tentativas,
    execucoes,
    definirTalento(valor) {
      talento = valor;
    },
    async listarFases() {
      return fasesDoCatalogo();
    },
    async buscarFase(id, semente = SEMENTE_DO_CATALOGO) {
      return buscarNoCatalogo(id, semente);
    },
    async abrirTentativa(fase, jogadorId, semente) {
      const tentativa: TentativaRegistro = {
        id: randomUUID(),
        jogadorId,
        faseId: fase.id,
        semente,
        largura: fase.largura,
        altura: fase.altura,
        limiteDePassos: fase.limiteDePassos,
        inicio: clonarPersonagem(fase.inicio),
        casas: fase.casas.map((casa) => ({ ...casa })),
        temNeblina: fase.temNeblina ?? false,
        programaAtual: [],
        blocosLiberados: fase.blocosLiberados.map((bloco) => ({ ...bloco })),
      };
      tentativas.push(tentativa);
      return clonarTentativa(tentativa);
    },
    async buscarTentativa(id) {
      const tentativa = tentativas.find((item) => item.id === id);
      return tentativa ? clonarTentativa(tentativa) : null;
    },
    async registrarExecucao(tentativa, resultado) {
      const id = randomUUID();
      execucoes.push({ id, tentativaId: tentativa.id, resultado });
      const guardada = tentativas.find((item) => item.id === tentativa.id);
      if (guardada) {
        guardada.programaAtual = structuredClone(resultado.programa);
      }
      return id;
    },
    async concluirFase(jogadorId, faseId, passos) {
      const existente = concluidas.find((item) => item.jogadorId === jogadorId && item.faseId === faseId);
      if (!existente) {
        concluidas.push({ jogadorId, faseId, passos });
        return;
      }
      existente.passos = Math.min(existente.passos, passos);
    },
    async buscarProgresso(jogadorId) {
      if (jogadorId !== JOGADOR_LOCAL) {
        return null;
      }
      return {
        fasesConcluidas: concluidas.filter((item) => item.jogadorId === jogadorId).map((item) => item.faseId),
        talento,
      };
    },
    async escolherTalento(jogadorId, valor) {
      if (jogadorId !== JOGADOR_LOCAL) {
        return "jogador_inexistente";
      }
      if (talento !== null) {
        return "ja_escolhido";
      }
      talento = valor;
      return "escolhido";
    },
  };

  return repo;
}

export interface RepositorioMemoria extends Repositorio {
  tentativas: TentativaRegistro[];
  execucoes: { id: string; tentativaId: string; resultado: Resultado }[];
  definirTalento(valor: string | null): void;
}

export function contarPassos(resultado: Resultado): number {
  return resultado.eventos.filter((evento) => evento.tipo === "acao" && evento.veredito !== "limite_de_passos").length;
}

function fasesDoCatalogo(): FaseRegistro[] {
  return IDS_DO_CATALOGO.flatMap((id) => buscarNoCatalogo(id, SEMENTE_DO_CATALOGO) ?? []);
}

function buscarNoCatalogo(id: string, semente: number): FaseRegistro | null {
  const fase = faseDoCatalogo(id, semente);
  return fase ? fichaDaFase(fase) : null;
}

function mapearTentativa(row: TentativaRow): TentativaRegistro {
  return {
    id: row.id,
    jogadorId: row.jogador_id,
    faseId: row.fase_id,
    semente: row.semente,
    largura: row.largura,
    altura: row.altura,
    limiteDePassos: row.limite_de_passos,
    inicio: clonarPersonagem(row.inicio_personagem),
    casas: row.casas.map((casa) => ({ ...casa })),
    temNeblina: row.tem_neblina,
    programaAtual: Array.isArray(row.programa_atual) ? row.programa_atual : [],
    blocosLiberados: row.blocos_liberados.map((bloco) => ({ ...bloco })),
  };
}

function clonarTentativa(tentativa: TentativaRegistro): TentativaRegistro {
  return {
    ...tentativa,
    inicio: clonarPersonagem(tentativa.inicio),
    casas: tentativa.casas.map((casa) => ({ ...casa })),
    programaAtual: structuredClone(tentativa.programaAtual),
    blocosLiberados: tentativa.blocosLiberados.map((bloco) => ({ ...bloco })),
  };
}

function clonarPersonagem(personagem: Personagem): Personagem {
  return {
    ...personagem,
    posicao: { ...personagem.posicao },
    alforje: [...personagem.alforje],
  };
}
