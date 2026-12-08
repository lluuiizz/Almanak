import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { criarServidor } from "./aplicacao.js";
import { faseDoCatalogo } from "./catalogo.js";
import { publicarCatalogo } from "./publicacao.js";
import { criarRepositorioMemoria, type RepositorioMemoria } from "./repositorio.js";

const naoChegou = { tipo: "nao", operando: { tipo: "sensor", nome: "destino" } };
const avancar = { tipo: "avancar" };

describe("API com o catálogo das doze fases", { concurrency: false }, () => {
  let servidor: Server;
  let porta: number;
  let repo: RepositorioMemoria;

  before(async () => {
    repo = criarRepositorioMemoria();
    await publicarCatalogo(repo);
    servidor = criarServidor(repo);
    await new Promise<void>((resolve) => {
      servidor.listen(0, "127.0.0.1", resolve);
    });
    porta = (servidor.address() as AddressInfo).port;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      servidor.close((erro) => (erro ? reject(erro) : resolve()));
    });
  });

  it("lista as doze fases em ordem, com textos e o aviso de sorteio", async () => {
    const resposta = await pedir(porta, "GET", "/fases");

    assert.equal(resposta.status, 200);
    assert.deepEqual(
      resposta.json.fases.map((fase: { id: string }) => fase.id),
      Array.from({ length: 12 }, (_, indice) => `fase-${indice + 1}`),
    );
    for (const fase of resposta.json.fases) {
      assert.ok(fase.nome.length > 0 && fase.enunciado.length > 0, fase.id);
    }
    assert.deepEqual(
      resposta.json.fases.filter((fase: { temSorteio: boolean }) => fase.temSorteio).map((fase: { id: string }) => fase.id),
      ["fase-4", "fase-5", "fase-6", "fase-10", "fase-12"],
    );
    assert.equal(resposta.json.fases[4].temNeblina, true);
  });

  it("abre a tentativa com o mapa sorteado pela semente informada", async () => {
    for (const semente of [1, 2, 3, 4, 5]) {
      const resposta = await pedir(porta, "POST", "/fases/fase-5/tentativas", { semente });
      const esperada = faseDoCatalogo("fase-5", semente);

      assert.equal(resposta.status, 201);
      assert.equal(resposta.json.semente, semente);
      assert.equal(resposta.json.estadoInicial.largura, esperada?.largura);
      assert.deepEqual(resposta.json.estadoInicial.casas, esperada?.casas);
    }
  });

  it("recusa uma semente que não é inteira e positiva", async () => {
    const resposta = await pedir(porta, "POST", "/fases/fase-4/tentativas", { semente: -3 });

    assert.equal(resposta.status, 422);
    assert.equal(resposta.json.erro, "semente_invalida");
  });

  it("executa a árvore da fase 3 e grava a fase concluída", async () => {
    const direita = { tipo: "mover", direcao: "direita" };
    const resposta = await jogar("fase-3", [
      direita,
      direita,
      {
        tipo: "se",
        pergunta: { tipo: "sensor", nome: "parede_frente" },
        entao: [{ tipo: "mover", direcao: "baixo" }, direita, direita, direita],
      },
    ]);

    assert.equal(resposta.status, 201);
    assert.equal(resposta.json.veredito, "vitoria");
    assert.ok(resposta.json.eventos.some((evento: { tipo: string }) => evento.tipo === "ramo"));
    const progresso = await pedir(porta, "GET", "/jogadores/00000000-0000-0000-0000-000000000001/progresso");
    assert.ok(progresso.json.fasesConcluidas.includes("fase-3"));
  });

  it("recusa um bloco que a fase ainda não libera", async () => {
    const resposta = await jogar("fase-2", [
      { tipo: "se", pergunta: { tipo: "sensor", nome: "parede_frente" }, entao: [] },
    ]);

    assert.equal(resposta.status, 422);
    assert.equal(resposta.json.erro, "bloco_nao_liberado");
  });

  it("devolve as casas do mundo em cada evento, sem o guarda depois do golpe", async () => {
    const resposta = await jogar("fase-6", [
      {
        tipo: "enquanto",
        pergunta: naoChegou,
        corpo: [
          { tipo: "se", pergunta: { tipo: "sensor", nome: "inimigo_frente" }, entao: [{ tipo: "atacar" }], senao: [avancar] },
        ],
      },
    ]);

    assert.equal(resposta.json.veredito, "vitoria");
    const ultimo = resposta.json.eventos.at(-1);
    assert.equal(ultimo.casas.some((casa: { tipo: string }) => casa.tipo === "inimigo"), false);
  });

  it("aplica o talento do jogador na execução da fase 11", async () => {
    const programa = [
      { tipo: "mover", direcao: "baixo" },
      { tipo: "virar", sentido: "esquerda" },
      {
        tipo: "enquanto",
        pergunta: naoChegou,
        corpo: [
          { tipo: "se", pergunta: { tipo: "sensor", nome: "inimigo_frente" }, entao: [{ tipo: "atacar" }], senao: [avancar] },
        ],
      },
    ];

    assert.equal((await jogar("fase-11", programa)).json.veredito, "vida_zerada");
    repo.definirTalento("pulso_firme");
    assert.equal((await jogar("fase-11", programa)).json.veredito, "vitoria");
  });

  async function jogar(faseId: string, programa: unknown[]) {
    const tentativa = await pedir(porta, "POST", `/fases/${faseId}/tentativas`, {});
    return pedir(porta, "POST", `/tentativas/${tentativa.json.id}/execucoes`, { programa });
  }
});

async function pedir(
  porta: number,
  metodo: string,
  caminho: string,
  corpo?: unknown,
): Promise<{ status: number; json: Record<string, any> }> {
  const resposta = await fetch(`http://127.0.0.1:${porta}${caminho}`, {
    method: metodo,
    headers: corpo === undefined ? undefined : { "Content-Type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await resposta.text();
  return { status: resposta.status, json: texto ? (JSON.parse(texto) as Record<string, any>) : {} };
}
