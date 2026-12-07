import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ProgramaInvalido, type Expressao, type NoPrograma } from "./arvore.js";
import { executar } from "./motor.js";
import type { Bloco, Casa, Tentativa } from "./tipos.js";

const direita: Bloco = { tipo: "mover", direcao: "direita" };
const baixo: Bloco = { tipo: "mover", direcao: "baixo" };
const cima: Bloco = { tipo: "mover", direcao: "cima" };
const avancar: Bloco = { tipo: "avancar" };
const atacar: Bloco = { tipo: "atacar" };
const pegar: Bloco = { tipo: "pegar" };

describe("vida e ataque", () => {
  it("nasce com a vida e o ataque definidos pela fase", () => {
    const resultado = executar(tentativa(["P."], [direita], { vida: 5, ataque: 3 }));

    assert.equal(resultado.eventos[0].personagem.vida, 5);
    assert.equal(resultado.eventos[0].personagem.ataque, 3);
  });

  it("perde a vida indicada pelos espinhos ao entrar na casa", () => {
    const resultado = executar(tentativa(["PS."], [direita], { vida: 5, casas: { S: { tipo: "espinhos", dano: 2 } } }));

    assert.equal(resultado.eventos[0].personagem.vida, 3);
    assert.equal(resultado.veredito, "sem_vitoria");
  });

  it("encerra em vida zerada e volta ao início quando a vida chega a zero", () => {
    const resultado = executar(
      tentativa(["PS.", "..."], [direita, baixo, cima, direita], { vida: 4, casas: { S: { tipo: "espinhos", dano: 2 } } }),
    );

    assert.equal(resultado.veredito, "vida_zerada");
    assert.equal(resultado.eventos.length, 3);
    assert.deepEqual(resultado.personagem.posicao, { x: 0, y: 0 });
    assert.equal(resultado.personagem.vida, 4);
  });

  it("recebe o golpe do inimigo que sobrevive ao ataque", () => {
    const resultado = executar(
      tentativa(["PG"], [atacar], { vida: 3, casas: { G: { tipo: "inimigo", resistencia: 2, dano: 1 } } }),
    );

    assert.equal(resultado.eventos[0].personagem.vida, 2);
    assert.equal(resultado.veredito, "sem_vitoria");
  });

  it("derruba o inimigo quando os golpes somam a resistência e libera a casa", () => {
    const resultado = executar(
      tentativa(["PGD"], [atacar, atacar, avancar, avancar], {
        vida: 3,
        casas: { G: { tipo: "inimigo", resistencia: 2, dano: 1 } },
      }),
    );

    assert.equal(resultado.veredito, "vitoria");
    assert.equal(resultado.personagem.vida, 2);
  });

  it("soma ao ataque o valor do item de ataque pego e tira o item do chão", () => {
    const resultado = executar(
      tentativa(["PE."], [direita, pegar, pegar], { casas: { E: { tipo: "item", conteudo: "espada" } } }),
    );

    assert.deepEqual(
      resultado.eventos.map((evento) => evento.personagem.ataque),
      [1, 3, 3],
    );
  });

  it("não altera o mapa da tentativa ao derrubar, abrir ou pegar", () => {
    const alvo = tentativa(["PGE"], [atacar, avancar, avancar, pegar], {
      casas: { G: { tipo: "inimigo", resistencia: 1 }, E: { tipo: "item", conteudo: "espada" } },
    });
    const antes = JSON.stringify(alvo.casas);

    executar(alvo);

    assert.equal(JSON.stringify(alvo.casas), antes);
  });
});

describe("porta", () => {
  const porta: Casa = { tipo: "porta", resistencia: 3 };

  it("não abre com ataque menor que a resistência", () => {
    const resultado = executar(tentativa(["PTD"], [atacar, avancar], { ataque: 1, casas: { T: porta } }));

    assert.equal(resultado.veredito, "parede");
  });

  it("abre com ataque suficiente e deixa passar", () => {
    const resultado = executar(tentativa(["PTD"], [atacar, avancar, avancar], { ataque: 3, casas: { T: porta } }));

    assert.equal(resultado.veredito, "vitoria");
  });

  it("libera o destino quando a porta tranca o próprio destino", () => {
    const resultado = executar(
      tentativa(["PT"], [atacar, avancar], { ataque: 3, casas: { T: { ...porta, liberaDestino: true } } }),
    );

    assert.equal(resultado.veredito, "vitoria");
  });
});

describe("comparações", () => {
  const casos: [Expressao, boolean][] = [
    [comparar(">=", "ataque", 1), true],
    [comparar(">=", "ataque", 2), false],
    [comparar("<=", "vida", 2), true],
    [comparar("<=", "vida", 1), false],
    [comparar(">", "vida", 1), true],
    [comparar("<", "vida", 2), false],
    [comparar("==", "vida", 2), true],
    [comparar("!=", "vida", 2), false],
    [comparar(">=", "ataque", "resistencia_porta"), false],
  ];

  for (const [pergunta, esperado] of casos) {
    it(`avalia ${JSON.stringify(pergunta)} como ${esperado}`, () => {
      const resultado = executar(
        tentativa(["P.T"], [{ tipo: "se", pergunta, entao: [direita], senao: [] }], {
          vida: 2,
          ataque: 1,
          casas: { T: { tipo: "porta", resistencia: 3 } },
        }),
      );

      assert.equal(resultado.personagem.posicao.x === 1, esperado);
    });
  }

  it("lê a vida no momento da pergunta", () => {
    const programa: NoPrograma[] = [direita, { tipo: "se", pergunta: comparar("<=", "vida", 3), entao: [direita] }];
    const resultado = executar(tentativa(["PS."], programa, { vida: 5, casas: { S: { tipo: "espinhos", dano: 2 } } }));

    assert.deepEqual(resultado.personagem.posicao, { x: 2, y: 0 });
  });

  it("recusa um valor desconhecido antes de gastar passo", () => {
    const programa: NoPrograma[] = [{ tipo: "se", pergunta: comparar(">=", "ouro", 1), entao: [direita] }];

    assert.throws(() => executar(tentativa(["P."], programa)), ProgramaInvalido);
  });
});

function comparar(operador: ">=" | "<=" | ">" | "<" | "==" | "!=", esquerda: string, direita: number | string): Expressao {
  return {
    tipo: "comparacao",
    operador,
    esquerda: { tipo: "valor", nome: esquerda },
    direita: typeof direita === "number" ? { tipo: "numero", valor: direita } : { tipo: "valor", nome: direita },
  };
}

function tentativa(
  planta: string[],
  programa: NoPrograma[],
  opcoes: { vida?: number; ataque?: number; casas?: Record<string, Casa> } = {},
): Tentativa {
  const legenda: Record<string, Casa> = {
    P: { tipo: "vazio" },
    ".": { tipo: "vazio" },
    D: { tipo: "destino" },
    ...opcoes.casas,
  };
  return {
    semente: 1,
    faseId: "fase-de-teste",
    largura: planta[0].length,
    altura: planta.length,
    casas: planta.flatMap((linha) => [...linha].map((simbolo) => ({ ...legenda[simbolo] }))),
    inicio: { posicao: { x: 0, y: 0 }, olhar: "leste", vida: opcoes.vida ?? 1, ataque: opcoes.ataque ?? 1, alforje: [] },
    limiteDePassos: 20,
    programa,
  };
}
