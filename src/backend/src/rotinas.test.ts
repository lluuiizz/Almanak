import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ProgramaInvalido, type NoPrograma } from "./arvore.js";
import { executar } from "./motor.js";
import type { Bloco, Tentativa } from "./tipos.js";

const direita: Bloco = { tipo: "mover", direcao: "direita" };
const baixo: Bloco = { tipo: "mover", direcao: "baixo" };
const passoDuplo: NoPrograma = { tipo: "rotina", nome: "passo_duplo", corpo: [direita, direita] };
const descer: NoPrograma = { tipo: "rotina", nome: "descer", corpo: [baixo] };

describe("rotinas", () => {
  it("executa o corpo ao ser chamada e continua no bloco seguinte da folha principal", () => {
    const resultado = executar(grade([passoDuplo, { tipo: "chamar", nome: "passo_duplo" }, baixo]));

    assert.deepEqual(resultado.personagem.posicao, { x: 2, y: 1 });
  });

  it("não executa a definição da rotina sem uma chamada", () => {
    const resultado = executar(grade([passoDuplo, baixo]));

    assert.deepEqual(resultado.personagem.posicao, { x: 0, y: 1 });
  });

  it("guarda várias rotinas, cada uma com o próprio corpo", () => {
    const resultado = executar(
      grade([passoDuplo, descer, { tipo: "chamar", nome: "descer" }, { tipo: "chamar", nome: "passo_duplo" }]),
    );

    assert.deepEqual(resultado.personagem.posicao, { x: 2, y: 1 });
  });

  it("pode ser chamada de dentro de um laço", () => {
    const resultado = executar(
      grade([descer, { tipo: "repetir", vezes: 2, corpo: [{ tipo: "chamar", nome: "descer" }] }]),
    );

    assert.deepEqual(resultado.personagem.posicao, { x: 0, y: 2 });
  });

  it("pode ser chamada de dentro de um enquanto", () => {
    const naoChegouNoFundo: NoPrograma = {
      tipo: "enquanto",
      pergunta: { tipo: "comparacao", operador: ">=", esquerda: { tipo: "valor", nome: "vida" }, direita: { tipo: "numero", valor: 1 } },
      corpo: [{ tipo: "chamar", nome: "descer" }],
    };
    const resultado = executar(grade([descer, naoChegouNoFundo]));

    assert.equal(resultado.veredito, "parede");
    assert.equal(resultado.eventos.filter((evento) => evento.tipo === "chamada").length, 4);
  });

  it("aponta os eventos de dentro da rotina para o corpo da definição", () => {
    const resultado = executar(grade([passoDuplo, { tipo: "chamar", nome: "passo_duplo" }]));

    assert.deepEqual(
      resultado.eventos.map((evento) => [evento.tipo, evento.caminho]),
      [
        ["chamada", [1]],
        ["acao", [0, "corpo", 0]],
        ["acao", [0, "corpo", 1]],
      ],
    );
  });

  it("recusa a chamada de um nome que não existe antes de gastar passo", () => {
    assert.throws(() => executar(grade([direita, { tipo: "chamar", nome: "sumida" }])), ProgramaInvalido);
  });

  it("recusa duas rotinas com o mesmo nome", () => {
    assert.throws(() => executar(grade([descer, descer])), ProgramaInvalido);
  });

  it("recusa rotina definida dentro de outro bloco", () => {
    assert.throws(() => executar(grade([{ tipo: "repetir", vezes: 1, corpo: [descer] }])), ProgramaInvalido);
  });

  it("corta a rotina que chama a si mesma sem fim", () => {
    const eco: NoPrograma = { tipo: "rotina", nome: "eco", corpo: [{ tipo: "chamar", nome: "eco" }] };
    const resultado = executar(grade([eco, { tipo: "chamar", nome: "eco" }]));

    assert.equal(resultado.veredito, "limite_de_passos");
    assert.equal(resultado.aviso, "repeticao_sem_fim");
  });
});

function grade(programa: NoPrograma[]): Tentativa {
  return {
    semente: 1,
    faseId: "fase-de-teste",
    largura: 4,
    altura: 4,
    casas: Array.from({ length: 16 }, () => ({ tipo: "vazio" as const })),
    inicio: { posicao: { x: 0, y: 0 }, olhar: "leste", vida: 1, ataque: 1, alforje: [] },
    limiteDePassos: 20,
    programa,
  };
}
