import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ProgramaInvalido, validarPrograma, type Expressao, type NoPrograma } from "./arvore.js";
import { FASE_1, abrirTentativa, escolherTalento, progressoInicial } from "./fase1.js";
import { executar } from "./motor.js";
import { exigirSensorConsultavel } from "./sensores.js";
import type { Bloco, Tentativa } from "./tipos.js";

const atacar: Bloco = { tipo: "atacar" };
const avancar: Bloco = { tipo: "avancar" };

describe("talentos como constantes somente leitura", () => {
  it("soma DANO_TALENTO = 1 a todo ataque com Pulso firme", () => {
    const comTalento = executar({ ...guardiao([atacar, avancar, avancar]), talento: "pulso_firme" });
    const semTalento = executar(guardiao([atacar, avancar, avancar]));

    assert.equal(comTalento.veredito, "vitoria");
    assert.equal(semTalento.veredito, "inimigo");
  });

  it("libera o sensor de armadilha só com Olhar atento", () => {
    assert.doesNotThrow(() => exigirSensorConsultavel("armadilha_frente", "olhar_atento"));
    assert.throws(() => exigirSensorConsultavel("armadilha_frente", "pulso_firme"));
  });

  it("lê ataque + DANO_TALENTO numa expressão", () => {
    const pergunta: Expressao = {
      tipo: "comparacao",
      operador: ">=",
      esquerda: { tipo: "soma", esquerda: { tipo: "valor", nome: "ataque" }, direita: { tipo: "valor", nome: "DANO_TALENTO" } },
      direita: { tipo: "numero", valor: 2 },
    };
    const programa: NoPrograma[] = [{ tipo: "se", pergunta, entao: [atacar], senao: [] }];

    assert.equal(executar({ ...guardiao(programa), talento: "pulso_firme" }).eventos.length, 2);
    assert.equal(executar(guardiao(programa)).eventos.length, 1);
  });

  it("vale zero para DANO_TALENTO sem Pulso firme", () => {
    const pergunta: Expressao = {
      tipo: "comparacao",
      operador: "==",
      esquerda: { tipo: "valor", nome: "DANO_TALENTO" },
      direita: { tipo: "numero", valor: 0 },
    };
    const resultado = executar({ ...guardiao([{ tipo: "se", pergunta, entao: [atacar] }]), talento: "olhar_atento" });

    assert.equal(resultado.eventos.length, 2);
  });

  it("recusa na validação um bloco que tente escrever DANO_TALENTO", () => {
    assert.throws(() => validarPrograma([{ tipo: "valor", nome: "DANO_TALENTO", escrita: true }]), /constante/);
    assert.throws(
      () =>
        validarPrograma([
          {
            tipo: "se",
            pergunta: {
              tipo: "comparacao",
              operador: ">=",
              esquerda: { tipo: "soma", esquerda: { tipo: "valor", nome: "DANO_TALENTO", escrita: true }, direita: { tipo: "numero", valor: 1 } },
              direita: { tipo: "numero", valor: 1 },
            },
            entao: [],
          },
        ]),
      ProgramaInvalido,
    );
  });

  it("leva o talento escolhido para as tentativas seguintes, com vida e ataque renovados", () => {
    const progresso = escolherTalento(progressoInicial(), "pulso_firme");
    const tentativa = abrirTentativa(FASE_1, [], 1, progresso.talento);

    assert.equal(tentativa.talento, "pulso_firme");
    assert.equal(tentativa.inicio.vida, FASE_1.inicio.vida);
    assert.equal(tentativa.inicio.ataque, FASE_1.inicio.ataque);
  });
});

function guardiao(programa: NoPrograma[]): Tentativa {
  return {
    semente: 1,
    faseId: "fase-de-teste",
    largura: 3,
    altura: 1,
    casas: [{ tipo: "vazio" }, { tipo: "inimigo", resistencia: 2 }, { tipo: "destino" }],
    inicio: { posicao: { x: 0, y: 0 }, olhar: "leste", vida: 1, ataque: 1, alforje: [] },
    limiteDePassos: 10,
    programa,
  };
}
