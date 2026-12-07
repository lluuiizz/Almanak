import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ProgramaInvalido, validarPrograma, type Expressao, type NoPrograma } from "./arvore.js";
import { executar } from "./motor.js";
import type { Bloco, Casa, Tentativa } from "./tipos.js";

const direita: Bloco = { tipo: "mover", direcao: "direita" };
const pegar: Bloco = { tipo: "pegar" };
const atacar: Bloco = { tipo: "atacar" };
const avancar: Bloco = { tipo: "avancar" };
const temChave: Expressao = { tipo: "alforje_contem", item: "chave" };

describe("alforje como array", () => {
  it("guarda os itens pegos na ordem, no próximo espaço livre", () => {
    const resultado = executar(corredor(["P", "pedra", "chave", "tocha"], [pegar, direita, pegar, direita, pegar, direita, pegar]));

    assert.deepEqual(resultado.personagem.alforje, ["pedra", "chave", "tocha"]);
  });

  it("gasta o passo e deixa o item no chão quando o alforje está cheio", () => {
    const resultado = executar(
      corredor(["pedra", "tocha"], [pegar, direita, pegar, { tipo: "mover", direcao: "esquerda" }, direita, pegar], 1),
    );

    assert.deepEqual(resultado.personagem.alforje, ["pedra"]);
    assert.equal(resultado.eventos.length, 6);
    assert.deepEqual(resultado.eventos[2].personagem.alforje, ["pedra"]);
  });

  it("não soma ao ataque o item que vai para o alforje", () => {
    const resultado = executar(corredor(["espada"], [pegar]));

    assert.equal(resultado.personagem.ataque, 1);
    assert.deepEqual(resultado.personagem.alforje, ["espada"]);
  });

  it("distingue a chave dos outros itens com algum item do alforje é chave", () => {
    const programa = (itens: string[]): NoPrograma[] => [
      ...itens.flatMap((): Bloco[] => [pegar, direita]),
      { tipo: "se", pergunta: temChave, entao: [{ tipo: "virar", sentido: "direita" }] },
    ];

    assert.equal(executar(corredor(["pedra", "chave", "P"], programa(["pedra", "chave"]))).personagem.olhar, "sul");
    assert.equal(executar(corredor(["pedra", "tocha", "P"], programa(["pedra", "tocha"]))).personagem.olhar, "leste");
  });

  it("percorre o alforje com para cada, expondo o item da vez", () => {
    const paraCada: NoPrograma = {
      tipo: "para_cada",
      corpo: [{ tipo: "se", pergunta: { tipo: "item_da_vez_e", item: "chave" }, entao: [direita] }],
    };
    const resultado = executar(corredor(["pedra", "chave", "tocha", "P"], [pegar, direita, pegar, direita, pegar, paraCada]));

    assert.deepEqual(resultado.personagem.posicao, { x: 3, y: 0 });
    assert.equal(resultado.eventos.filter((evento) => evento.tipo === "laco").length, 4);
  });

  it("usa a chave na porta à frente, abre a passagem e tira a chave da fileira", () => {
    const resultado = executar(corredor(["chave", "T", "D"], [pegar, { tipo: "usar", item: "chave" }, avancar, avancar]));

    assert.equal(resultado.veredito, "vitoria");
    assert.deepEqual(resultado.personagem.alforje, []);
  });

  it("não abre a porta ao usar uma chave que não está no alforje", () => {
    const resultado = executar(corredor(["P", "T", "D"], [{ tipo: "usar", item: "chave" }, avancar]));

    assert.equal(resultado.veredito, "parede");
  });

  it("gasta o passo e mantém a chave ao usá-la sem porta à frente", () => {
    const resultado = executar(corredor(["chave", "P"], [pegar, { tipo: "usar", item: "chave" }]));

    assert.equal(resultado.eventos.length, 2);
    assert.deepEqual(resultado.personagem.alforje, ["chave"]);
  });

  it("usa o item da vez dentro do para cada", () => {
    const paraCada: NoPrograma = { tipo: "para_cada", corpo: [{ tipo: "usar" }] };
    const resultado = executar(corredor(["chave", "T", "D"], [pegar, paraCada, avancar, avancar]));

    assert.equal(resultado.veredito, "vitoria");
  });

  it("copia o item equipado para a mão e soma o dano dele no ataque", () => {
    const resultado = executar(
      corredor(["espada", "G", "D"], [pegar, { tipo: "equipar", item: "espada" }, atacar, avancar, avancar], 4, {
        G: { tipo: "inimigo", resistencia: 3 },
      }),
    );

    assert.equal(resultado.veredito, "vitoria");
    assert.equal(resultado.personagem.mao, "espada");
    assert.deepEqual(resultado.personagem.alforje, ["espada"]);
  });

  it("não equipa um item que não está no alforje", () => {
    const resultado = executar(corredor(["P"], [{ tipo: "equipar", item: "espada" }]));

    assert.equal(resultado.personagem.mao ?? null, null);
  });

  it("recusa item da vez fora de um para cada", () => {
    assert.throws(() => executar(corredor(["P"], [{ tipo: "usar" }])), ProgramaInvalido);
    assert.throws(
      () => executar(corredor(["P"], [{ tipo: "se", pergunta: { tipo: "item_da_vez_e", item: "chave" }, entao: [] }])),
      ProgramaInvalido,
    );
  });

  it("valida na árvore os blocos e perguntas do alforje", () => {
    assert.doesNotThrow(() =>
      validarPrograma([
        { tipo: "usar", item: "chave" },
        { tipo: "equipar", item: "espada" },
        { tipo: "para_cada", corpo: [{ tipo: "usar" }] },
        { tipo: "se", pergunta: { tipo: "alforje_contem", item: "chave" }, entao: [] },
        { tipo: "se", pergunta: { tipo: "item_da_vez_e", item: "chave" }, entao: [] },
      ]),
    );
    assert.throws(() => validarPrograma([{ tipo: "usar", item: "" }]), ProgramaInvalido);
    assert.throws(() => validarPrograma([{ tipo: "se", pergunta: { tipo: "para_cada", corpo: [] }, entao: [] }]), ProgramaInvalido);
    assert.throws(() => validarPrograma([{ tipo: "alforje_contem", item: "chave" }]), ProgramaInvalido);
  });
});

function corredor(
  conteudos: string[],
  programa: NoPrograma[],
  capacidade = 4,
  extras: Record<string, Casa> = {},
): Tentativa {
  const casa = (simbolo: string): Casa => {
    if (simbolo === "P") return { tipo: "vazio" };
    if (simbolo === "D") return { tipo: "destino" };
    if (simbolo === "T") return { tipo: "porta", resistencia: 99 };
    if (extras[simbolo]) return { ...extras[simbolo] };
    return { tipo: "item", conteudo: simbolo };
  };
  return {
    semente: 1,
    faseId: "fase-de-teste",
    largura: conteudos.length,
    altura: 1,
    casas: conteudos.map(casa),
    inicio: { posicao: { x: 0, y: 0 }, olhar: "leste", vida: 1, ataque: 1, alforje: [], capacidadeDoAlforje: capacidade },
    limiteDePassos: 30,
    programa,
  };
}
