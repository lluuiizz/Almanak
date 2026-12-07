import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Expressao, NoPrograma } from "./arvore.js";
import { executar } from "./motor.js";
import type { Bloco, Casa, Direcao, Evento, Tentativa } from "./tipos.js";

const avancar: Bloco = { tipo: "avancar" };
const atacar: Bloco = { tipo: "atacar" };
const virarDireita: Bloco = { tipo: "virar", sentido: "direita" };
const parede: Expressao = { tipo: "sensor", nome: "parede_frente" };
const inimigo: Expressao = { tipo: "sensor", nome: "inimigo_frente" };

describe("laço enquanto", () => {
  it("relê a condição no início de cada volta", () => {
    const enquanto: NoPrograma = { tipo: "enquanto", pergunta: parede, corpo: [virarDireita] };
    const resultado = executar(tentativa(["...", "..."], "norte", [enquanto]));

    assert.deepEqual(situacoes(resultado.eventos), ["recomecou", "terminou"]);
    assert.equal(resultado.personagem.olhar, "leste");
  });

  it("executa ações e condicionais no corpo e para quando a condição fica falsa", () => {
    const enquanto: NoPrograma = {
      tipo: "enquanto",
      pergunta: { tipo: "sensor", nome: "item_aqui" },
      corpo: [{ tipo: "se", pergunta: parede, entao: [virarDireita], senao: [avancar] }],
    };
    const resultado = executar(tentativa([".III"], "oeste", [enquanto], { x: 3, y: 0 }));

    assert.deepEqual(resultado.personagem.posicao, { x: 0, y: 0 });
    assert.deepEqual(situacoes(resultado.eventos), ["recomecou", "recomecou", "recomecou", "terminou"]);
  });

  it("aponta o caminho do corpo do laço nos eventos de dentro dele", () => {
    const enquanto: NoPrograma = { tipo: "enquanto", pergunta: parede, corpo: [virarDireita] };
    const resultado = executar(tentativa(["..."], "norte", [enquanto]));

    assert.deepEqual(
      resultado.eventos.map((evento) => evento.caminho),
      [[0], [0, "corpo", 0], [0]],
    );
  });

  it("encerra em vitória no meio do laço sem continuar o corpo", () => {
    const enquanto: NoPrograma = { tipo: "enquanto", pergunta: { tipo: "sensor", nome: "item_aqui" }, corpo: [avancar, avancar] };
    const resultado = executar(tentativa(["IID."], "leste", [enquanto], { x: 0, y: 0 }));

    assert.equal(resultado.veredito, "vitoria");
    assert.equal(resultado.eventos.at(-1)?.tipo, "acao");
  });

  it("corta a repetição sem fim no limite de passos com aviso", () => {
    const enquanto: NoPrograma = { tipo: "enquanto", pergunta: parede, corpo: [atacar] };
    const resultado = executar({ ...tentativa(["."], "norte", [enquanto]), limiteDePassos: 5 });

    assert.equal(resultado.veredito, "limite_de_passos");
    assert.equal(resultado.aviso, "repeticao_sem_fim");
    assert.deepEqual(resultado.personagem.posicao, { x: 0, y: 0 });
  });

  it("corta na hora a volta que não gasta passo, porque o mundo não muda", () => {
    const enquanto: NoPrograma = {
      tipo: "enquanto",
      pergunta: parede,
      corpo: [{ tipo: "se", pergunta: inimigo, entao: [atacar] }],
    };
    const resultado = executar(tentativa(["."], "norte", [enquanto]));

    assert.equal(resultado.veredito, "limite_de_passos");
    assert.equal(resultado.aviso, "repeticao_sem_fim");
    assert.equal(resultado.eventos.at(-1)?.tipo, "laco");
  });

  it("não avisa repetição sem fim quando o limite estoura fora de um laço", () => {
    const resultado = executar({ ...tentativa(["...."], "leste", [avancar, avancar]), limiteDePassos: 1 });

    assert.equal(resultado.veredito, "limite_de_passos");
    assert.equal(resultado.aviso, undefined);
  });
});

function tentativa(
  planta: string[],
  olhar: Direcao,
  programa: NoPrograma[],
  posicao = { x: 0, y: 0 },
): Tentativa {
  const legenda: Record<string, Casa> = {
    ".": { tipo: "vazio" },
    "#": { tipo: "parede" },
    D: { tipo: "destino" },
    I: { tipo: "item", conteudo: "pedra" },
  };
  return {
    semente: 1,
    faseId: "fase-de-teste",
    largura: planta[0].length,
    altura: planta.length,
    casas: planta.flatMap((linha) => [...linha].map((simbolo) => ({ ...legenda[simbolo] }))),
    inicio: { posicao, olhar, vida: 1, ataque: 1, alforje: [] },
    limiteDePassos: 20,
    programa,
  };
}

function situacoes(eventos: Evento[]) {
  return eventos.flatMap((evento) => (evento.tipo === "laco" ? [evento.situacao] : []));
}
