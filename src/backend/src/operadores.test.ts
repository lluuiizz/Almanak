import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BlocoNaoLiberado, ProgramaInvalido, type Expressao, type NoPrograma } from "./arvore.js";
import { executar } from "./motor.js";
import type { Casa, Direcao, Tentativa } from "./tipos.js";

const parede: Expressao = { tipo: "sensor", nome: "parede_frente" };
const inimigo: Expressao = { tipo: "sensor", nome: "inimigo_frente" };
const passagem: Expressao = { tipo: "sensor", nome: "passagem_esquerda" };
const destino: Expressao = { tipo: "sensor", nome: "destino" };
const verdadeiro: Expressao = { tipo: "nao", operando: destino };
const falso: Expressao = destino;
const vidaBaixa: Expressao = {
  tipo: "comparacao",
  operador: "<=",
  esquerda: { tipo: "valor", nome: "vida" },
  direita: { tipo: "numero", valor: 2 },
};

describe("operadores não, e e ou", () => {
  it("inverte um sensor com não", () => {
    assert.equal(responde({ tipo: "nao", operando: parede }, ["P."], "leste"), true);
    assert.equal(responde({ tipo: "nao", operando: parede }, ["P#"], "leste"), false);
  });

  it("inverte uma comparação com não", () => {
    assert.equal(responde({ tipo: "nao", operando: vidaBaixa }, ["P."], "leste", 3), true);
    assert.equal(responde({ tipo: "nao", operando: vidaBaixa }, ["P."], "leste", 2), false);
  });

  it("só é verdadeiro com e quando os dois lados concordam", () => {
    const tabela: [Expressao, Expressao, boolean][] = [
      [verdadeiro, verdadeiro, true],
      [verdadeiro, falso, false],
      [falso, verdadeiro, false],
      [falso, falso, false],
    ];
    for (const [esquerda, direita, esperado] of tabela) {
      assert.equal(responde({ tipo: "e", esquerda, direita }, ["P."], "leste"), esperado);
    }
  });

  it("basta um lado verdadeiro com ou", () => {
    const tabela: [Expressao, Expressao, boolean][] = [
      [verdadeiro, verdadeiro, true],
      [verdadeiro, falso, true],
      [falso, verdadeiro, true],
      [falso, falso, false],
    ];
    for (const [esquerda, direita, esperado] of tabela) {
      assert.equal(responde({ tipo: "ou", esquerda, direita }, ["P."], "leste"), esperado);
    }
  });

  it("lê as duas partes de parede à frente e passagem à esquerda no momento da pergunta", () => {
    const pergunta: Expressao = { tipo: "e", esquerda: parede, direita: passagem };

    assert.equal(responde(pergunta, [".#", "P#"], "leste", 1, { x: 0, y: 1 }), true);
    assert.equal(responde(pergunta, ["##", "P#"], "leste", 1, { x: 0, y: 1 }), false);
    assert.equal(responde(pergunta, [".#", "P."], "leste", 1, { x: 0, y: 1 }), false);
  });

  it("mistura sensor e comparação em inimigo à frente ou vida baixa", () => {
    const pergunta: Expressao = { tipo: "ou", esquerda: inimigo, direita: vidaBaixa };

    assert.equal(responde(pergunta, ["PG"], "leste", 5), true);
    assert.equal(responde(pergunta, ["P."], "leste", 2), true);
    assert.equal(responde(pergunta, ["P."], "leste", 5), false);
  });

  it("confere as partes de um operador antes de gastar passo", () => {
    const desconhecido: Expressao = {
      tipo: "nao",
      operando: { tipo: "comparacao", operador: ">=", esquerda: { tipo: "valor", nome: "ouro" }, direita: { tipo: "numero", valor: 1 } },
    };
    const armadilha: Expressao = { tipo: "e", esquerda: parede, direita: { tipo: "sensor", nome: "armadilha_frente" } };

    assert.throws(() => responde(desconhecido, ["P."], "leste"), ProgramaInvalido);
    assert.throws(() => responde(armadilha, ["P."], "leste"), BlocoNaoLiberado);
  });
});

describe("sensor de passagem à esquerda", () => {
  it("vê passagem quando a casa à esquerda do olhar está livre", () => {
    assert.equal(responde(passagem, [".", "P"], "leste", 1, { x: 0, y: 1 }), true);
    assert.equal(responde(passagem, ["D", "P"], "leste", 1, { x: 0, y: 1 }), true);
  });

  it("não vê passagem na borda, na parede, na porta ou no inimigo", () => {
    assert.equal(responde(passagem, ["P"], "leste"), false);
    assert.equal(responde(passagem, ["#", "P"], "leste", 1, { x: 0, y: 1 }), false);
    assert.equal(responde(passagem, ["T", "P"], "leste", 1, { x: 0, y: 1 }), false);
    assert.equal(responde(passagem, ["G", "P"], "leste", 1, { x: 0, y: 1 }), false);
  });

  it("acompanha o olhar", () => {
    assert.equal(responde(passagem, ["P.", "##"], "sul"), true);
    assert.equal(responde(passagem, ["P.", "##"], "norte"), false);
  });
});

function responde(
  pergunta: Expressao,
  planta: string[],
  olhar: Direcao,
  vida = 1,
  posicao = { x: 0, y: 0 },
): boolean {
  const programa: NoPrograma[] = [{ tipo: "se", pergunta, entao: [{ tipo: "virar", sentido: "direita" }] }];
  const resultado = executar(tentativa(planta, olhar, vida, posicao, programa));
  return resultado.personagem.olhar !== olhar;
}

function tentativa(planta: string[], olhar: Direcao, vida: number, posicao: { x: number; y: number }, programa: NoPrograma[]): Tentativa {
  const legenda: Record<string, Casa> = {
    P: { tipo: "vazio" },
    ".": { tipo: "vazio" },
    "#": { tipo: "parede" },
    D: { tipo: "destino" },
    G: { tipo: "inimigo" },
    T: { tipo: "porta", resistencia: 3 },
  };
  return {
    semente: 1,
    faseId: "fase-de-teste",
    largura: planta[0].length,
    altura: planta.length,
    casas: planta.flatMap((linha) => [...linha].map((simbolo) => ({ ...legenda[simbolo] }))),
    inicio: { posicao, olhar, vida, ataque: 1, alforje: [] },
    limiteDePassos: 20,
    programa,
  };
}

