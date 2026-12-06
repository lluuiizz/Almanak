import { ProgramaInvalido, type Expressao, type OperadorComparacao, type Valor } from "./arvore.js";
import { exigirSensorConsultavel, lerSensor } from "./sensores.js";
import type { Mundo, Personagem } from "./tipos.js";

export interface Contexto {
  readonly personagem: Personagem;
  readonly mundo: Mundo;
}

const VALORES: Readonly<Record<string, (contexto: Contexto) => number>> = {
  vida: ({ personagem }) => personagem.vida,
  ataque: ({ personagem }) => personagem.ataque,
  resistencia_porta: ({ mundo }) => resistenciaDaPorta(mundo),
};

const COMPARADORES: Readonly<Record<OperadorComparacao, (a: number, b: number) => boolean>> = {
  ">=": (a, b) => a >= b,
  "<=": (a, b) => a <= b,
  ">": (a, b) => a > b,
  "<": (a, b) => a < b,
  "==": (a, b) => a === b,
  "!=": (a, b) => a !== b,
};

export function exigirAvaliavel(expressao: Expressao, talento: string | null): void {
  switch (expressao.tipo) {
    case "sensor":
      exigirSensorConsultavel(expressao.nome, talento);
      return;
    case "comparacao":
      exigirValorConhecido(expressao.esquerda);
      exigirValorConhecido(expressao.direita);
      return;
    case "nao":
      exigirAvaliavel(expressao.operando, talento);
      return;
    case "e":
    case "ou":
      exigirAvaliavel(expressao.esquerda, talento);
      exigirAvaliavel(expressao.direita, talento);
      return;
  }
}

export function avaliar(expressao: Expressao, contexto: Contexto): boolean {
  switch (expressao.tipo) {
    case "sensor":
      return lerSensor(expressao.nome, contexto.personagem, contexto.mundo);
    case "comparacao":
      return COMPARADORES[expressao.operador](lerValor(expressao.esquerda, contexto), lerValor(expressao.direita, contexto));
    case "nao":
      return !avaliar(expressao.operando, contexto);
    case "e":
      return avaliar(expressao.esquerda, contexto) && avaliar(expressao.direita, contexto);
    case "ou":
      return avaliar(expressao.esquerda, contexto) || avaliar(expressao.direita, contexto);
  }
}

function exigirValorConhecido(valor: Valor): void {
  if (valor.tipo === "valor" && !(valor.nome in VALORES)) {
    throw new ProgramaInvalido(`valor desconhecido: ${valor.nome}`);
  }
}

function lerValor(valor: Valor, contexto: Contexto): number {
  return valor.tipo === "numero" ? valor.valor : VALORES[valor.nome](contexto);
}

function resistenciaDaPorta(mundo: Mundo): number {
  const porta = mundo.casas.find((casa) => casa.tipo === "porta");
  return porta ? (porta.resistencia ?? 1) : 0;
}
