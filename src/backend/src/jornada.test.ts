import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { Pool } from "pg";
import { criarServidor } from "./aplicacao.js";
import type { Expressao, NoPrograma } from "./arvore.js";
import { IDS_DO_CATALOGO } from "./catalogo.js";
import {
  JOGADOR_LOCAL,
  criarRepositorioMemoria,
  criarRepositorioPg,
  sincronizarCatalogo,
  type Repositorio,
} from "./repositorio.js";
import type { Bloco } from "./tipos.js";

const direita: Bloco = { tipo: "mover", direcao: "direita" };
const baixo: Bloco = { tipo: "mover", direcao: "baixo" };
const cima: Bloco = { tipo: "mover", direcao: "cima" };
const avancar: Bloco = { tipo: "avancar" };
const atacar: Bloco = { tipo: "atacar" };
const girarEsquerda: Bloco = { tipo: "virar", sentido: "esquerda" };
const girarDireita: Bloco = { tipo: "virar", sentido: "direita" };
const paredeFrente: Expressao = { tipo: "sensor", nome: "parede_frente" };
const inimigoFrente: Expressao = { tipo: "sensor", nome: "inimigo_frente" };
const naoChegou: Expressao = { tipo: "nao", operando: { tipo: "sensor", nome: "destino" } };
const ateChegar = (no: NoPrograma): NoPrograma => ({ tipo: "enquanto", pergunta: naoChegou, corpo: [no] });

/** As soluções do README. A da fase 11 é a do Pulso firme. */
const SOLUCOES: Record<string, NoPrograma[]> = {
  "fase-1": [direita, direita],
  "fase-2": [direita, direita, direita, direita, baixo, baixo],
  "fase-3": [direita, direita, { tipo: "se", pergunta: paredeFrente, entao: [baixo, direita, direita, direita] }],
  "fase-4": [
    direita,
    direita,
    { tipo: "se", pergunta: paredeFrente, entao: [baixo, direita, direita, direita], senao: [direita, direita] },
  ],
  "fase-5": [
    { tipo: "enquanto", pergunta: { tipo: "nao", operando: paredeFrente }, corpo: [avancar] },
    girarDireita,
    avancar,
  ],
  "fase-6": [
    ateChegar({
      tipo: "se",
      pergunta: inimigoFrente,
      entao: [atacar],
      senaoSe: [{ pergunta: paredeFrente, entao: [girarEsquerda] }],
      senao: [avancar],
    }),
  ],
  "fase-7": [{ tipo: "repetir", vezes: 3, corpo: [direita, direita, cima] }],
  "fase-8": [
    {
      tipo: "rotina",
      nome: "contornar",
      corpo: [girarEsquerda, avancar, girarDireita, avancar, avancar, girarDireita, avancar, girarEsquerda],
    },
    { tipo: "repetir", vezes: 3, corpo: [{ tipo: "chamar", nome: "contornar" }] },
  ],
  "fase-9": [
    direita,
    direita,
    direita,
    {
      tipo: "se",
      pergunta: {
        tipo: "comparacao",
        operador: ">=",
        esquerda: { tipo: "valor", nome: "ataque" },
        direita: { tipo: "valor", nome: "resistencia_porta" },
      },
      entao: [atacar],
      senao: [cima, { tipo: "pegar" }],
    },
    direita,
    atacar,
    avancar,
  ],
  "fase-10": [
    ateChegar({
      tipo: "se",
      pergunta: { tipo: "alforje_contem", item: "chave" },
      entao: [{ tipo: "usar", item: "chave" }, avancar],
      senao: [avancar, { tipo: "pegar" }],
    }),
  ],
  "fase-11": [
    baixo,
    girarEsquerda,
    ateChegar({ tipo: "se", pergunta: inimigoFrente, entao: [atacar], senao: [avancar] }),
  ],
  "fase-12": [
    ateChegar({
      tipo: "se",
      pergunta: { tipo: "e", esquerda: paredeFrente, direita: { tipo: "sensor", nome: "passagem_esquerda" } },
      entao: [girarEsquerda, avancar],
      senaoSe: [
        {
          pergunta: {
            tipo: "ou",
            esquerda: inimigoFrente,
            direita: {
              tipo: "comparacao",
              operador: "<=",
              esquerda: { tipo: "valor", nome: "vida" },
              direita: { tipo: "numero", valor: 2 },
            },
          },
          entao: [{ tipo: "recuar" }],
        },
      ],
      senao: [avancar],
    }),
  ],
};

interface Ambiente {
  repo: Repositorio;
  jogadorId: string;
  pool?: Pool;
  encerrar(): Promise<void>;
}

async function emMemoria(): Promise<Ambiente> {
  return { repo: criarRepositorioMemoria(), jogadorId: JOGADOR_LOCAL, async encerrar() {} };
}

/** Os scripts de inicialização são idempotentes; o jogador do teste é apagado no fim. */
async function noPostgres(url: string): Promise<Ambiente> {
  const pool = new Pool({ connectionString: url });
  for (const script of ["01-schema.sql", "02-seeds.sql"]) {
    await pool.query(await readFile(new URL(`../../database/init/${script}`, import.meta.url), "utf8"));
  }
  await sincronizarCatalogo(pool);
  await sincronizarCatalogo(pool);
  const jogadorId = randomUUID();
  await pool.query("INSERT INTO jogadores (id, nome) VALUES ($1, 'Teste')", [jogadorId]);
  return {
    repo: criarRepositorioPg(pool),
    jogadorId,
    pool,
    async encerrar() {
      await pool.query("DELETE FROM jogadores WHERE id = $1", [jogadorId]);
      await pool.end();
    },
  };
}

jornada("em memória", emMemoria);

const urlDeTeste = process.env.TEST_DATABASE_URL;
jornada("no Postgres", () => noPostgres(urlDeTeste ?? ""), urlDeTeste ? false : "defina TEST_DATABASE_URL");

function jornada(nome: string, preparar: () => Promise<Ambiente>, skip: string | false = false): void {
  describe(`jornada pelas doze fases ${nome}`, { concurrency: false, skip }, () => {
    let ambiente: Ambiente;
    let servidor: Server;
    let base: string;

    before(async () => {
      ambiente = await preparar();
      servidor = criarServidor(ambiente.repo);
      await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
      base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
    });

    after(async () => {
      servidor.closeAllConnections();
      await new Promise((resolve) => servidor.close(resolve));
      await ambiente.encerrar();
    });

    async function pedir(metodo: string, caminho: string, corpo?: unknown) {
      const resposta = await fetch(base + caminho, {
        method: metodo,
        ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
      });
      return { status: resposta.status, json: (await resposta.json()) as Record<string, any> };
    }
    const abrir = (faseId: string, extra: object = {}) =>
      pedir("POST", `/fases/${faseId}/tentativas`, { jogadorId: ambiente.jogadorId, ...extra });
    const executar = (id: string, programa: unknown) => pedir("POST", `/tentativas/${id}/execucoes`, { programa });

    it("entrega a ficha completa de cada fase", async () => {
      const { json } = await pedir("GET", "/fases");
      assert.deepEqual(json.fases.map((fase: { id: string }) => fase.id), IDS_DO_CATALOGO);
      const ficha = await pedir("GET", "/fases/fase-5");
      assert.equal(ficha.json.ordem, 5);
      assert.equal(ficha.json.nome, "O corredor cego");
      assert.equal(ficha.json.temNeblina, true);
      assert.ok(ficha.json.enunciado && ficha.json.dica);
      assert.equal((await pedir("GET", "/fases/fase-13")).status, 404);
    });

    it("grava o talento uma única vez e recusa um desconhecido", async () => {
      const caminho = `/jogadores/${ambiente.jogadorId}/talento`;
      assert.equal((await pedir("POST", caminho, { talento: "voar" })).status, 422);
      const escolha = await pedir("POST", caminho, { talento: "pulso_firme" });
      assert.equal(escolha.status, 200);
      assert.equal(escolha.json.talento, "pulso_firme");
      const troca = await pedir("POST", caminho, { talento: "olhar_atento" });
      assert.equal(troca.status, 409);
      assert.equal(troca.json.erro, "talento_ja_escolhido");
      assert.equal((await pedir("POST", `/jogadores/${randomUUID()}/talento`, { talento: "pulso_firme" })).status, 404);
    });

    it("sorteia o mapa pela semente e o conserva na tentativa", async () => {
      const larguras = new Set<number>();
      for (let semente = 1; semente <= 20; semente += 1) {
        const { json } = await abrir("fase-5", { semente });
        assert.equal(json.semente, semente);
        assert.equal(json.estadoInicial.temNeblina, true);
        larguras.add(json.estadoInicial.largura);
        assert.deepEqual((await pedir("GET", `/tentativas/${json.id}`)).json.estadoInicial, json.estadoInicial);
      }
      assert.equal(larguras.size, 3);
      assert.equal((await abrir("fase-5", { semente: 1.5 })).status, 400);
      assert.equal((await abrir("fase-5", { jogadorId: randomUUID() })).status, 404);
    });

    it("vence as doze fases com as soluções do README e guarda o progresso", async () => {
      for (const faseId of IDS_DO_CATALOGO) {
        for (const semente of [1, 2, 3, 4, 5, undefined]) {
          const { json, status } = await abrir(faseId, semente === undefined ? {} : { semente });
          assert.equal(status, 201, faseId);
          const resultado = await executar(json.id, SOLUCOES[faseId]);
          assert.equal(resultado.status, 201, `${faseId}: ${JSON.stringify(resultado.json)}`);
          assert.equal(resultado.json.veredito, "vitoria", `${faseId}, semente ${json.semente}`);
        }
      }
      const { json } = await pedir("GET", `/jogadores/${ambiente.jogadorId}/progresso`);
      assert.deepEqual(json.fasesConcluidas, IDS_DO_CATALOGO);
      assert.equal(json.talento, "pulso_firme");
    });

    it("conta ações, e não decisões, no recorde de passos", async (t) => {
      if (!ambiente.pool) {
        t.skip("o recorde só é lido no banco");
        return;
      }
      const { rows } = await ambiente.pool.query(
        "SELECT menor_passos FROM progresso_fases WHERE jogador_id = $1 AND fase_id = 'fase-7'",
        [ambiente.jogadorId],
      );
      assert.equal(rows[0].menor_passos, 9);
    });

    it("recusa, em qualquer nível, bloco de uma fase posterior", async () => {
      const casos: [string, NoPrograma[]][] = [
        ["fase-2", [{ tipo: "se", pergunta: paredeFrente, entao: [] }]],
        ["fase-3", SOLUCOES["fase-4"]],
        ["fase-3", [{ tipo: "se", pergunta: { tipo: "nao", operando: paredeFrente }, entao: [] }]],
        ["fase-3", [{ tipo: "se", pergunta: inimigoFrente, entao: [] }]],
        ["fase-5", [{ tipo: "enquanto", pergunta: paredeFrente, corpo: [atacar] }]],
        ["fase-7", SOLUCOES["fase-8"]],
        ["fase-8", SOLUCOES["fase-9"]],
        ["fase-11", SOLUCOES["fase-12"]],
        ["fase-12", [{ tipo: "para_cada", corpo: [] }]],
      ];
      for (const [faseId, programa] of casos) {
        const { json } = await abrir(faseId);
        const resultado = await executar(json.id, programa);
        assert.equal(resultado.status, 422, faseId);
        assert.equal(resultado.json.erro, "bloco_nao_liberado", faseId);
        assert.deepEqual((await pedir("GET", `/tentativas/${json.id}`)).json.programaAtual, []);
      }
    });

    it("corta um repetir gigante de corpo vazio", async () => {
      const { json } = await abrir("fase-7");
      const resultado = await executar(json.id, [{ tipo: "repetir", vezes: 1_000_000_000, corpo: [] }, direita]);
      assert.equal(resultado.status, 201);
      assert.equal(resultado.json.veredito, "limite_de_passos");
      assert.equal(resultado.json.aviso, "repeticao_sem_fim");
      assert.ok(resultado.json.eventos.length <= 1000);
    });
  });
}
