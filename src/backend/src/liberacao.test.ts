import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BlocoNaoLiberado, type Expressao, type NoPrograma } from "./arvore.js";
import { faseDoCatalogo } from "./catalogo.js";
import { exigirBlocosLiberados } from "./liberacao.js";
import type { BlocoLiberado } from "./tipos.js";

const direita: NoPrograma = { tipo: "mover", direcao: "direita" };
const parede: Expressao = { tipo: "sensor", nome: "parede_frente" };

describe("blocos liberados na árvore do programa", () => {
  it("aceita só movimentos na fase 1 e recusa um se", () => {
    const fase1 = liberadosDa("fase-1");

    assert.doesNotThrow(() => exigirBlocosLiberados([direita, direita], fase1));
    assert.throws(() => exigirBlocosLiberados([{ tipo: "se", pergunta: parede, entao: [] }], fase1), BlocoNaoLiberado);
  });

  it("exige o senão liberado para usar senão ou senão se", () => {
    const comSenao: NoPrograma[] = [{ tipo: "se", pergunta: parede, entao: [direita], senao: [direita] }];

    assert.throws(() => exigirBlocosLiberados(comSenao, liberadosDa("fase-3")), BlocoNaoLiberado);
    assert.doesNotThrow(() => exigirBlocosLiberados(comSenao, liberadosDa("fase-4")));
  });

  it("confere blocos aninhados no corpo e nas perguntas", () => {
    const enquanto: NoPrograma[] = [
      { tipo: "enquanto", pergunta: { tipo: "nao", operando: parede }, corpo: [{ tipo: "avancar" }] },
    ];

    assert.throws(() => exigirBlocosLiberados(enquanto, liberadosDa("fase-4")), BlocoNaoLiberado);
    assert.doesNotThrow(() => exigirBlocosLiberados(enquanto, liberadosDa("fase-5")));
  });

  it("libera definir e chamar rotina juntos", () => {
    const programa: NoPrograma[] = [
      { tipo: "rotina", nome: "contornar", corpo: [{ tipo: "avancar" }] },
      { tipo: "chamar", nome: "contornar" },
    ];

    assert.throws(() => exigirBlocosLiberados(programa, liberadosDa("fase-7")), BlocoNaoLiberado);
    assert.doesNotThrow(() => exigirBlocosLiberados(programa, liberadosDa("fase-8")));
  });

  it("confere o operador da comparação e os valores lidos", () => {
    const comparar = (operador: ">=" | "<=", nome: string): NoPrograma[] => [
      {
        tipo: "se",
        pergunta: { tipo: "comparacao", operador, esquerda: { tipo: "valor", nome }, direita: { tipo: "numero", valor: 2 } },
        entao: [],
      },
    ];

    assert.doesNotThrow(() => exigirBlocosLiberados(comparar(">=", "ataque"), liberadosDa("fase-9")));
    assert.throws(() => exigirBlocosLiberados(comparar("<=", "ataque"), liberadosDa("fase-9")), BlocoNaoLiberado);
    assert.throws(() => exigirBlocosLiberados(comparar(">=", "DANO_TALENTO"), liberadosDa("fase-9")), BlocoNaoLiberado);
  });

  it("aceita usar com item e a pergunta sobre o alforje a partir da fase 10", () => {
    const programa: NoPrograma[] = [
      { tipo: "se", pergunta: { tipo: "alforje_contem", item: "chave" }, entao: [{ tipo: "usar", item: "chave" }] },
    ];

    assert.throws(() => exigirBlocosLiberados(programa, liberadosDa("fase-9")), BlocoNaoLiberado);
    assert.doesNotThrow(() => exigirBlocosLiberados(programa, liberadosDa("fase-10")));
  });

  it("aceita e, ou e recuar na fase 12", () => {
    const programa: NoPrograma[] = [
      {
        tipo: "se",
        pergunta: { tipo: "e", esquerda: parede, direita: { tipo: "sensor", nome: "passagem_esquerda" } },
        entao: [{ tipo: "recuar" }],
      },
    ];

    assert.throws(() => exigirBlocosLiberados(programa, liberadosDa("fase-11")), BlocoNaoLiberado);
    assert.doesNotThrow(() => exigirBlocosLiberados(programa, liberadosDa("fase-12")));
  });

  it("recusa blocos que nenhuma fase libera", () => {
    const todos = liberadosDa("fase-12");

    assert.throws(() => exigirBlocosLiberados([{ tipo: "para_cada", corpo: [] }], todos), BlocoNaoLiberado);
    assert.throws(() => exigirBlocosLiberados([{ tipo: "valor", nome: "vida", escrita: true }], todos), BlocoNaoLiberado);
  });
});

function liberadosDa(id: string): BlocoLiberado[] {
  const fase = faseDoCatalogo(id, 1);
  assert.ok(fase);
  return fase.blocosLiberados;
}
