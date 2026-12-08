import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import type { NoPrograma } from "./arvore.js";
import type { BlocoLiberado, Casa, Personagem, Resultado } from "./tipos.js";

export const JOGADOR_LOCAL = "00000000-0000-0000-0000-000000000001";

export interface FaseRegistro {
  id: string;
  ordem: number;
  nome: string;
  conceito: string;
  descricao: string | null;
  enunciado: string;
  dica: string | null;
  largura: number;
  altura: number;
  limiteDePassos: number;
  temNeblina: boolean;
  condicaoDeVitoria: string;
  inicio: Personagem;
  casas: Casa[];
  blocosLiberados: BlocoLiberado[];
}

export interface TentativaRegistro {
  id: string;
  jogadorId: string;
  faseId: string;
  semente: number;
  largura: number;
  altura: number;
  limiteDePassos: number;
  temNeblina: boolean;
  inicio: Personagem;
  casas: Casa[];
  programaAtual: NoPrograma[];
  blocosLiberados: BlocoLiberado[];
}

export interface ProgressoRegistro {
  fasesConcluidas: string[];
  talento: string | null;
}

export type ResultadoEscolhaTalento =
  | "ok"
  | "jogador_nao_encontrado"
  | "talento_invalido"
  | "talento_ja_escolhido";

export interface Repositorio {
  listarFases(): Promise<FaseRegistro[]>;
  buscarFase(id: string): Promise<FaseRegistro | null>;
  salvarFase(fase: FaseRegistro): Promise<void>;
  abrirTentativa(fase: FaseRegistro, jogadorId: string, semente: number): Promise<TentativaRegistro>;
  buscarTentativa(id: string): Promise<TentativaRegistro | null>;
  registrarExecucao(tentativa: TentativaRegistro, resultado: Resultado): Promise<string>;
  concluirFase(jogadorId: string, faseId: string, passos: number): Promise<void>;
  escolherTalento(jogadorId: string, talentoId: string): Promise<ResultadoEscolhaTalento>;
  buscarProgresso(jogadorId: string): Promise<ProgressoRegistro | null>;
}

interface FaseRow {
  id: string;
  ordem: number;
  nome: string;
  conceito: string;
  descricao: string | null;
  enunciado: string;
  dica: string | null;
  largura: number;
  altura: number;
  limite_de_passos: number;
  tem_neblina: boolean;
  condicao_de_vitoria: string;
  inicio_personagem: Personagem;
  casas_base: Casa[];
  blocos_liberados: BlocoLiberado[];
}

interface TentativaRow {
  id: string;
  jogador_id: string;
  fase_id: string;
  semente: number;
  largura: number;
  altura: number;
  limite_de_passos: number;
  tem_neblina: boolean;
  inicio_personagem: Personagem;
  casas: Casa[];
  programa_atual: NoPrograma[];
  blocos_liberados: BlocoLiberado[];
}

export async function migrarBancoSeNecessario(pool: Pool): Promise<void> {
  await pool.query(`
    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'fases' AND column_name = 'enunciado'
      ) THEN
        ALTER TABLE fases ADD COLUMN enunciado TEXT;
        UPDATE fases
        SET enunciado = 'Player, o seu objetivo é chegar até o quadrado escrito Destino. Para isso você dispõe das seguintes ações: mover-se à direita, mover-se à esquerda, mover-se para cima/baixo. Arraste os blocos de ações para o "Programador de ações" e aperte o botão de Play para que inicie a sequência.'
        WHERE id = 'fase-1';
        UPDATE fases SET enunciado = '' WHERE enunciado IS NULL;
        ALTER TABLE fases ALTER COLUMN enunciado SET NOT NULL;
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'fases' AND column_name = 'dica'
      ) THEN
        ALTER TABLE fases ADD COLUMN dica TEXT;
        UPDATE fases
        SET dica = 'Um único bloco "mover-se à direita" faz o personagem dar um passo e parar no marco X. Coloque dois blocos "mover-se à direita" e aperte Play para alcançar o Destino!'
        WHERE id = 'fase-1';
      END IF;

      UPDATE fases
      SET enunciado = 'Player, o seu objetivo é chegar até o quadrado escrito Destino. Para isso você dispõe das seguintes ações: mover-se à direita, mover-se à esquerda, mover-se para cima/baixo. Arraste os blocos de ações para o "Programador de ações" e aperte o botão de Play para que inicie a sequência.',
          dica = 'Um único bloco "mover-se à direita" faz o personagem dar um passo e parar no marco X. Coloque dois blocos "mover-se à direita" e aperte Play para alcançar o Destino!',
          tem_neblina = FALSE,
          descricao = 'Um e dois passos até o destino.'
      WHERE id = 'fase-1';

      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'chk_fases_casas_base_tamanho'
      ) THEN
        ALTER TABLE fases
        ADD CONSTRAINT chk_fases_casas_base_tamanho
        CHECK (jsonb_typeof(casas_base) = 'array' AND jsonb_array_length(casas_base) = largura * altura);
      END IF;
    END $$;
  `);
}

export function criarRepositorioPg(pool: Pool): Repositorio {
  return {
    async listarFases() {
      const resultado = await pool.query<FaseRow>(
        `SELECT id, ordem, nome, conceito, descricao, enunciado, dica, largura, altura,
                limite_de_passos, tem_neblina, condicao_de_vitoria,
                inicio_personagem, casas_base, blocos_liberados
         FROM fases
         ORDER BY ordem`,
      );
      return resultado.rows.map(mapearFase);
    },

    async buscarFase(id) {
      const resultado = await pool.query<FaseRow>(
        `SELECT id, ordem, nome, conceito, descricao, enunciado, dica, largura, altura,
                limite_de_passos, tem_neblina, condicao_de_vitoria,
                inicio_personagem, casas_base, blocos_liberados
         FROM fases
         WHERE id = $1`,
        [id],
      );
      const row = resultado.rows[0];
      return row ? mapearFase(row) : null;
    },

    async salvarFase(fase) {
      await pool.query(
        `INSERT INTO fases (
           id, ordem, nome, conceito, descricao, enunciado, dica, largura, altura,
           limite_de_passos, tem_neblina, condicao_de_vitoria,
           inicio_personagem, casas_base, blocos_liberados
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb, $14::jsonb, $15::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           ordem = EXCLUDED.ordem,
           nome = EXCLUDED.nome,
           conceito = EXCLUDED.conceito,
           descricao = EXCLUDED.descricao,
           enunciado = EXCLUDED.enunciado,
           dica = EXCLUDED.dica,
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
          fase.enunciado,
          fase.dica,
          fase.largura,
          fase.altura,
          fase.limiteDePassos,
          fase.temNeblina,
          fase.condicaoDeVitoria,
          JSON.stringify(fase.inicio),
          JSON.stringify(fase.casas),
          JSON.stringify(fase.blocosLiberados),
        ],
      );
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
                f.blocos_liberados, f.tem_neblina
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
            resultadoExecucao.eventos.length,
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

    async escolherTalento(jogadorId, talentoId) {
      const jogador = await pool.query<{ talento_id: string | null }>(
        `SELECT talento_id FROM jogadores WHERE id = $1`,
        [jogadorId],
      );
      if (jogador.rows.length === 0) {
        return "jogador_nao_encontrado";
      }
      if (jogador.rows[0].talento_id !== null) {
        return "talento_ja_escolhido";
      }
      const talentoExiste = await pool.query<{ id: string }>(
        `SELECT id FROM talentos WHERE id = $1`,
        [talentoId],
      );
      if (talentoExiste.rows.length === 0) {
        return "talento_invalido";
      }
      const atualizado = await pool.query(
        `UPDATE jogadores
         SET talento_id = $2, atualizado_em = NOW()
         WHERE id = $1 AND talento_id IS NULL`,
        [jogadorId, talentoId],
      );
      return (atualizado.rowCount ?? 0) > 0 ? "ok" : "talento_ja_escolhido";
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
  };
}

export function criarRepositorioMemoria(opcoes?: { talento?: string | null }): RepositorioMemoria {
  const fases: FaseRegistro[] = [
    {
      id: "fase-1",
      ordem: 1,
      nome: "Tutorial",
      conceito: "Sequência",
      descricao: "Um e dois passos até o destino.",
      enunciado:
        'Player, o seu objetivo é chegar até o quadrado escrito Destino. Para isso você dispõe das seguintes ações: mover-se à direita, mover-se à esquerda, mover-se para cima/baixo. Arraste os blocos de ações para o "Programador de ações" e aperte o botão de Play para que inicie a sequência.',
      dica:
        'Um único bloco "mover-se à direita" faz o personagem dar um passo e parar no marco X. Coloque dois blocos "mover-se à direita" e aperte Play para alcançar o Destino!',
      largura: 3,
      altura: 1,
      limiteDePassos: 8,
      temNeblina: false,
      condicaoDeVitoria: "chegar_no_destino",
      inicio: {
        posicao: { x: 0, y: 0 },
        olhar: "leste",
        vida: 1,
        ataque: 1,
        alforje: [],
      },
      casas: [{ tipo: "vazio" }, { tipo: "vazio", marco: true }, { tipo: "destino" }],
      blocosLiberados: [
        { tipo: "mover", direcao: "esquerda" },
        { tipo: "mover", direcao: "direita" },
        { tipo: "mover", direcao: "cima" },
        { tipo: "mover", direcao: "baixo" },
      ],
    },
  ];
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
    adicionarFase(fase) {
      const indice = fases.findIndex((item) => item.id === fase.id);
      if (indice >= 0) {
        fases[indice] = clonarFase(fase);
      } else {
        fases.push(clonarFase(fase));
      }
    },
    removerFase(id) {
      const indice = fases.findIndex((item) => item.id === id);
      if (indice >= 0) {
        fases.splice(indice, 1);
      }
    },
    async listarFases() {
      return fases.map(clonarFase).sort((a, b) => a.ordem - b.ordem);
    },
    async salvarFase(fase) {
      repo.adicionarFase(fase);
    },
    async buscarFase(id) {
      const fase = fases.find((item) => item.id === id);
      return fase ? clonarFase(fase) : null;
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
        temNeblina: fase.temNeblina,
        inicio: clonarPersonagem(fase.inicio),
        casas: fase.casas.map((casa) => ({ ...casa })),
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
        guardada.programaAtual = resultado.programa.map((bloco) => ({ ...bloco }));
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
    async escolherTalento(jogadorId, talentoId) {
      if (jogadorId !== JOGADOR_LOCAL) {
        return "jogador_nao_encontrado";
      }
      if (talento !== null) {
        return "talento_ja_escolhido";
      }
      if (talentoId !== "pulso_firme" && talentoId !== "olhar_atento") {
        return "talento_invalido";
      }
      talento = talentoId;
      return "ok";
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
  };

  return repo;
}

export interface RepositorioMemoria extends Repositorio {
  tentativas: TentativaRegistro[];
  execucoes: { id: string; tentativaId: string; resultado: Resultado }[];
  definirTalento(valor: string | null): void;
  adicionarFase(fase: FaseRegistro): void;
  removerFase(id: string): void;
}

function mapearFase(row: FaseRow): FaseRegistro {
  return {
    id: row.id,
    ordem: row.ordem,
    nome: row.nome,
    conceito: row.conceito,
    descricao: row.descricao,
    enunciado: row.enunciado,
    dica: row.dica ?? null,
    largura: row.largura,
    altura: row.altura,
    limiteDePassos: row.limite_de_passos,
    temNeblina: Boolean(row.tem_neblina),
    condicaoDeVitoria: row.condicao_de_vitoria,
    inicio: clonarPersonagem(row.inicio_personagem),
    casas: row.casas_base.map((casa) => ({ ...casa })),
    blocosLiberados: row.blocos_liberados.map((bloco) => ({ ...bloco })),
  };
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
    temNeblina: Boolean(row.tem_neblina),
    inicio: clonarPersonagem(row.inicio_personagem),
    casas: row.casas.map((casa) => ({ ...casa })),
    programaAtual: Array.isArray(row.programa_atual) ? row.programa_atual : [],
    blocosLiberados: row.blocos_liberados.map((bloco) => ({ ...bloco })),
  };
}

function clonarFase(fase: FaseRegistro): FaseRegistro {
  return {
    ...fase,
    inicio: clonarPersonagem(fase.inicio),
    casas: fase.casas.map((casa) => ({ ...casa })),
    blocosLiberados: fase.blocosLiberados.map((bloco) => ({ ...bloco })),
  };
}

function clonarTentativa(tentativa: TentativaRegistro): TentativaRegistro {
  return {
    ...tentativa,
    inicio: clonarPersonagem(tentativa.inicio),
    casas: tentativa.casas.map((casa) => ({ ...casa })),
    programaAtual: tentativa.programaAtual.map((bloco) => ({ ...bloco }) as NoPrograma),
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
