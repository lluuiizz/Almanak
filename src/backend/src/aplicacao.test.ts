import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import type { Server } from "node:http";
import { criarServidor } from "./aplicacao.js";
import { JOGADOR_LOCAL, criarRepositorioMemoria, type RepositorioMemoria } from "./repositorio.js";

describe("API da fase 1", { concurrency: false }, () => {
  let servidor: Server;
  let porta: number;
  let repo: RepositorioMemoria;

  before(async () => {
    repo = criarRepositorioMemoria({ talento: "pulso_firme" });
    servidor = criarServidor(repo);
    await new Promise<void>((resolve) => {
      servidor.listen(0, "127.0.0.1", resolve);
    });
    const endereco = servidor.address() as AddressInfo;
    porta = endereco.port;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      servidor.close((erro) => (erro ? reject(erro) : resolve()));
    });
  });

  it("lista a fase 1 e os quatro movimentos com enunciado, dica e temNeblina", async () => {
    const resposta = await pedir(porta, "GET", "/fases");

    assert.equal(resposta.status, 200);
    assert.equal(resposta.json.fases.length, 1);
    const fase1 = resposta.json.fases[0];
    assert.equal(fase1.id, "fase-1");
    assert.equal(fase1.temNeblina, false);
    assert.equal(fase1.descricao, "Um e dois passos até o destino.");
    assert.match(fase1.enunciado, /Player, o seu objetivo é chegar até o quadrado escrito Destino/);
    assert.match(fase1.dica, /Um único bloco "mover-se à direita"/);
    assert.deepEqual(
      fase1.blocosLiberados.map((bloco: { direcao: string }) => bloco.direcao),
      ["esquerda", "direita", "cima", "baixo"],
    );
  });

  it("busca fase por id retornando enunciado, dica e temNeblina, e dica ausente como null", async () => {
    const resposta = await pedir(porta, "GET", "/fases/fase-1");

    assert.equal(resposta.status, 200);
    assert.equal(resposta.json.id, "fase-1");
    assert.equal(resposta.json.temNeblina, false);
    assert.equal(resposta.json.descricao, "Um e dois passos até o destino.");
    assert.match(resposta.json.enunciado, /Player, o seu objetivo é chegar até o quadrado escrito Destino/);
    assert.match(resposta.json.dica, /Um único bloco "mover-se à direita"/);

    // Adiciona temporariamente uma fase sem dica no repositório de memória para testar serialização com null
    const repoFases = await repo.listarFases();
    repo.adicionarFase({
      ...repoFases[0],
      id: "fase-sem-dica",
      ordem: 2,
      nome: "Sem dica",
      enunciado: "Enunciado teste",
      dica: null,
      temNeblina: true,
    });

    try {
      const respostaSemDica = await pedir(porta, "GET", "/fases/fase-sem-dica");
      assert.equal(respostaSemDica.status, 200);
      assert.equal(respostaSemDica.json.dica, null);
      assert.equal(respostaSemDica.json.temNeblina, true);
      assert.equal(respostaSemDica.json.enunciado, "Enunciado teste");
    } finally {
      repo.removerFase("fase-sem-dica");
    }
  });

  it("abre a tentativa com semente, estado inicial e temNeblina visíveis", async () => {
    const resposta = await pedir(porta, "POST", "/fases/fase-1/tentativas", {});

    assert.equal(resposta.status, 201);
    assert.equal(resposta.json.semente, 1);
    assert.equal(resposta.json.faseId, "fase-1");
    assert.equal(resposta.json.temNeblina, false);
    assert.equal(resposta.json.estadoInicial.temNeblina, false);
    assert.deepEqual(resposta.json.estadoInicial.personagem.posicao, { x: 0, y: 0 });
    assert.deepEqual(
      resposta.json.estadoInicial.casas.map((casa: { tipo: string; marco?: boolean }) =>
        casa.tipo === "destino" ? "destino" : casa.marco ? "X" : "vazio",
      ),
      ["vazio", "X", "destino"],
    );

    const consultada = await pedir(porta, "GET", `/tentativas/${resposta.json.id}`);
    assert.equal(consultada.status, 200);
    assert.equal(consultada.json.temNeblina, false);
    assert.equal(consultada.json.estadoInicial.temNeblina, false);
  });

  it("executa dois passos até a vitória e um passo para no X", async () => {
    const abertura = await pedir(porta, "POST", "/fases/fase-1/tentativas", {});
    const id = abertura.json.id as string;

    const umPasso = await pedir(porta, "POST", `/tentativas/${id}/execucoes`, {
      programa: [{ tipo: "mover", direcao: "direita" }],
    });
    assert.equal(umPasso.status, 201);
    assert.equal(umPasso.json.veredito, "sem_vitoria");
    assert.deepEqual(umPasso.json.personagem.posicao, { x: 1, y: 0 });
    assert.equal(umPasso.json.eventos.length, 1);

    const doisPassos = await pedir(porta, "POST", `/tentativas/${id}/execucoes`, {
      programa: [
        { tipo: "mover", direcao: "direita" },
        { tipo: "mover", direcao: "direita" },
      ],
    });
    assert.equal(doisPassos.status, 201);
    assert.equal(doisPassos.json.veredito, "vitoria");
    assert.deepEqual(doisPassos.json.personagem.posicao, { x: 2, y: 0 });
    assert.deepEqual(
      doisPassos.json.eventos.map((evento: { veredito: string }) => evento.veredito),
      ["sem_vitoria", "vitoria"],
    );
  });

  it("reexecuta a mesma tentativa no mesmo mapa sorteado", async () => {
    const abertura = await pedir(porta, "POST", "/fases/fase-1/tentativas", {});
    const id = abertura.json.id as string;
    const casasAntes = JSON.stringify(abertura.json.estadoInicial.casas);
    const semente = abertura.json.semente;

    await pedir(porta, "POST", `/tentativas/${id}/execucoes`, {
      programa: [{ tipo: "mover", direcao: "cima" }],
    });
    const deNovo = await pedir(porta, "GET", `/tentativas/${id}`);

    assert.equal(deNovo.json.semente, semente);
    assert.equal(JSON.stringify(deNovo.json.estadoInicial.casas), casasAntes);
    assert.deepEqual(deNovo.json.estadoInicial.personagem.posicao, { x: 0, y: 0 });
    assert.equal(deNovo.json.programaAtual.length, 1);
  });

  it("recusa bloco não liberado sem gravar execução nem mudar o mundo", async () => {
    const abertura = await pedir(porta, "POST", "/fases/fase-1/tentativas", {});
    const id = abertura.json.id as string;
    const antes = repo.tentativas.find((item) => item.id === id);
    const casas = JSON.stringify(antes?.casas);
    const inicio = JSON.stringify(antes?.inicio);
    const execucoes = repo.execucoes.length;

    const resposta = await pedir(porta, "POST", `/tentativas/${id}/execucoes`, {
      programa: [{ tipo: "atacar" }],
    });

    const depois = repo.tentativas.find((item) => item.id === id);
    assert.equal(resposta.status, 422);
    assert.equal(resposta.json.erro, "bloco_nao_liberado");
    assert.equal(JSON.stringify(depois?.casas), casas);
    assert.equal(JSON.stringify(depois?.inicio), inicio);
    assert.equal(depois?.programaAtual.length, 0);
    assert.equal(repo.execucoes.length, execucoes);
  });

  it("recusa encaixe inválido sem gravar execução", async () => {
    const abertura = await pedir(porta, "POST", "/fases/fase-1/tentativas", {});
    const id = abertura.json.id as string;
    const execucoes = repo.execucoes.length;

    const sensorNoCorpo = await pedir(porta, "POST", `/tentativas/${id}/execucoes`, {
      programa: [
        {
          tipo: "mover",
          direcao: "direita",
          corpo: [{ tipo: "sensor", nome: "parede_frente" }],
        },
      ],
    });
    const acaoNaPergunta = await pedir(porta, "POST", `/tentativas/${id}/execucoes`, {
      programa: [
        {
          tipo: "se",
          pergunta: { tipo: "mover", direcao: "direita" },
          entao: [],
        },
      ],
    });
    const constante = await pedir(porta, "POST", `/tentativas/${id}/execucoes`, {
      programa: [{ tipo: "valor", nome: "DANO_TALENTO", escrita: true }],
    });

    assert.equal(sensorNoCorpo.status, 422);
    assert.equal(sensorNoCorpo.json.erro, "programa_invalido");
    assert.equal(acaoNaPergunta.status, 422);
    assert.equal(constante.status, 422);
    assert.match(constante.json.mensagem, /constante/);
    assert.equal(repo.execucoes.length, execucoes);
  });

  it("registra a vitória, mantém o talento e renova vida e ataque", async () => {
    const abertura = await pedir(porta, "POST", "/fases/fase-1/tentativas", {});
    await pedir(porta, "POST", `/tentativas/${abertura.json.id}/execucoes`, {
      programa: [
        { tipo: "mover", direcao: "direita" },
        { tipo: "mover", direcao: "direita" },
      ],
    });

    const progresso = await pedir(porta, "GET", `/jogadores/${JOGADOR_LOCAL}/progresso`);
    const seguinte = await pedir(porta, "POST", "/fases/fase-1/tentativas", {});

    assert.equal(progresso.status, 200);
    assert.deepEqual(progresso.json.fasesConcluidas, ["fase-1"]);
    assert.equal(progresso.json.talento, "pulso_firme");
    assert.equal(seguinte.json.estadoInicial.personagem.vida, 1);
    assert.equal(seguinte.json.estadoInicial.personagem.ataque, 1);
  });

  it("publica se e sensor em blocosLiberados de uma fase do catálogo (#81)", async () => {
    const repoFases = await repo.listarFases();
    repo.adicionarFase({
      ...repoFases[0],
      id: "fase-3-teste",
      ordem: 3,
      nome: "O muro",
      conceito: "se e sensor",
      blocosLiberados: [
        { tipo: "mover", direcao: "direita" },
        { tipo: "mover", direcao: "baixo" },
        { tipo: "se" },
        { tipo: "sensor", nome: "parede_frente" },
      ],
    });

    try {
      const resposta = await pedir(porta, "GET", "/fases/fase-3-teste");
      assert.equal(resposta.status, 200);
      assert.deepEqual(resposta.json.blocosLiberados, [
        { tipo: "mover", direcao: "direita" },
        { tipo: "mover", direcao: "baixo" },
        { tipo: "se" },
        { tipo: "sensor", nome: "parede_frente" },
      ]);
    } finally {
      repo.removerFase("fase-3-teste");
    }
  });

  it("persiste a escolha do talento uma única vez e rejeita talento inválido ou duplicado (#19)", async () => {
    repo.definirTalento(null);

    const invalido = await pedir(porta, "POST", `/jogadores/${JOGADOR_LOCAL}/talento`, {
      talento: "inexistente",
    });
    assert.equal(invalido.status, 422);
    assert.equal(invalido.json.erro, "talento_invalido");

    const escolha = await pedir(porta, "POST", `/jogadores/${JOGADOR_LOCAL}/talento`, {
      talento: "olhar_atento",
    });
    assert.equal(escolha.status, 200);
    assert.equal(escolha.json.talento, "olhar_atento");

    const leitura = await pedir(porta, "GET", `/jogadores/${JOGADOR_LOCAL}/progresso`);
    assert.equal(leitura.status, 200);
    assert.equal(leitura.json.talento, "olhar_atento");

    const repetida = await pedir(porta, "POST", `/jogadores/${JOGADOR_LOCAL}/talento`, {
      talento: "pulso_firme",
    });
    assert.equal(repetida.status, 409);
    assert.equal(repetida.json.erro, "talento_ja_escolhido");

    repo.definirTalento("pulso_firme");
  });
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
  return {
    status: resposta.status,
    json: texto ? (JSON.parse(texto) as Record<string, any>) : {},
  };
}
