import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ProgramaInvalido, validarPrograma, type NoPrograma } from "./arvore.js";
import { executar } from "./motor.js";
import type { Bloco, Evento, Tentativa } from "./tipos.js";

const direita: Bloco = { tipo: "mover", direcao: "direita" };
const virarDireita: Bloco = { tipo: "virar", sentido: "direita" };

describe("laço repetir N vezes", () => {
  it("executa o corpo exatamente N vezes, na ordem escrita", () => {
    const resultado = executar(corredor([{ tipo: "repetir", vezes: 3, corpo: [direita] }]));

    assert.deepEqual(resultado.personagem.posicao, { x: 3, y: 0 });
    assert.deepEqual(voltas(resultado.eventos), [
      [1, "recomecou"],
      [2, "recomecou"],
      [3, "recomecou"],
      [4, "terminou"],
    ]);
  });

  it("não executa o corpo quando N é zero", () => {
    const resultado = executar(corredor([{ tipo: "repetir", vezes: 0, corpo: [direita] }]));

    assert.deepEqual(resultado.personagem.posicao, { x: 0, y: 0 });
    assert.deepEqual(voltas(resultado.eventos), [[1, "terminou"]]);
  });

  it("encerra em vitória no meio da repetição sem continuar o corpo", () => {
    const resultado = executar(corredor([{ tipo: "repetir", vezes: 9, corpo: [direita] }]));

    assert.equal(resultado.veredito, "vitoria");
    assert.deepEqual(resultado.personagem.posicao, { x: 5, y: 0 });
    assert.equal(resultado.eventos.at(-1)?.tipo, "acao");
  });

  it("aceita no corpo os mesmos encaixes de um enquanto", () => {
    const programa: NoPrograma[] = [
      {
        tipo: "repetir",
        vezes: 2,
        corpo: [
          { tipo: "se", pergunta: { tipo: "sensor", nome: "parede_frente" }, entao: [virarDireita] },
          { tipo: "enquanto", pergunta: { tipo: "sensor", nome: "parede_frente" }, corpo: [virarDireita] },
          direita,
        ],
      },
    ];
    const resultado = executar(corredor(programa));

    assert.deepEqual(resultado.personagem.posicao, { x: 2, y: 0 });
  });

  it("não termina em limite de passos quando o corpo não anda", () => {
    const resultado = executar(corredor([{ tipo: "repetir", vezes: 3, corpo: [] }]));

    assert.equal(resultado.veredito, "sem_vitoria");
    assert.equal(resultado.aviso, undefined);
  });

  it("aceita N inteiro e não negativo na árvore", () => {
    assert.doesNotThrow(() => validarPrograma([{ tipo: "repetir", vezes: 0, corpo: [] }]));
    assert.throws(() => validarPrograma([{ tipo: "repetir", vezes: -1, corpo: [] }]), ProgramaInvalido);
    assert.throws(() => validarPrograma([{ tipo: "repetir", vezes: 1.5, corpo: [] }]), ProgramaInvalido);
  });
});

function corredor(programa: NoPrograma[]): Tentativa {
  return {
    semente: 1,
    faseId: "fase-de-teste",
    largura: 6,
    altura: 1,
    casas: [
      { tipo: "vazio" },
      { tipo: "vazio" },
      { tipo: "vazio" },
      { tipo: "vazio" },
      { tipo: "vazio" },
      { tipo: "destino" },
    ],
    inicio: { posicao: { x: 0, y: 0 }, olhar: "leste", vida: 1, ataque: 1, alforje: [] },
    limiteDePassos: 20,
    programa,
  };
}

function voltas(eventos: Evento[]) {
  return eventos.flatMap((evento) => (evento.tipo === "laco" ? [[evento.volta, evento.situacao]] : []));
}
