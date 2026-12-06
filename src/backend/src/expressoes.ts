import { ProgramaInvalido, type Expressao, type OperadorComparacao, type Valor } from "./arvore.js";
import { exigirSensorConsultavel, lerSensor } from "./sensores.js";
import { danoDoTalento } from "./talentos.js";
import type { Mundo, Personagem } from "./tipos.js";

export interface Contexto {
  readonly personagem: Personagem;
  readonly mundo: Mundo;
  readonly itemDaVez?: string;
  readonly talento: string | null;
}

export interface Restricoes {
  readonly talento: string | null;
  readonly dentroDeParaCada: boolean;
}

const VALORES: Readonly<Record<string, (contexto: Contexto) => number>> = {
  vida: ({ personagem }) => personagem.vida,
  ataque: ({ personagem }) => personagem.ataque,
  resistencia_porta: ({ mundo }) => resistenciaDaPorta(mundo),
  DANO_TALENTO: ({ talento }) => danoDoTalento(talento),
};

const COMPARADORES: Readonly<Record<OperadorComparacao, (a: number, b: number) => boolean>> = {
  ">=": (a, b) => a >= b,
  "<=": (a, b) => a <= b,
  ">": (a, b) => a > b,
  "<": (a, b) => a < b,
  "==": (a, b) => a === b,
  "!=": (a, b) => a !== b,
};

export function exigirAvaliavel(expressao: Expressao, restricoes: Restricoes): void {
  switch (expressao.tipo) {
    case "sensor":
      exigirSensorConsultavel(expressao.nome, restricoes.talento);
      return;
    case "comparacao":
      exigirValorConhecido(expressao.esquerda);
      exigirValorConhecido(expressao.direita);
      return;
    case "nao":
      exigirAvaliavel(expressao.operando, restricoes);
      return;
    case "e":
    case "ou":
      exigirAvaliavel(expressao.esquerda, restricoes);
      exigirAvaliavel(expressao.direita, restricoes);
      return;
    case "alforje_contem":
      return;
    case "item_da_vez_e":
      if (!restricoes.dentroDeParaCada) {
        throw new ProgramaInvalido("item da vez fora de um para cada");
      }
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
    case "alforje_contem":
      return contexto.personagem.alforje.includes(expressao.item);
    case "item_da_vez_e":
      return contexto.itemDaVez === expressao.item;
  }
}

function exigirValorConhecido(valor: Valor): void {
  if (valor.tipo === "soma") {
    exigirValorConhecido(valor.esquerda);
    exigirValorConhecido(valor.direita);
  } else if (valor.tipo === "valor" && !(valor.nome in VALORES)) {
    throw new ProgramaInvalido(`valor desconhecido: ${valor.nome}`);
  }
}

function lerValor(valor: Valor, contexto: Contexto): number {
  switch (valor.tipo) {
    case "numero":
      return valor.valor;
    case "valor":
      return VALORES[valor.nome](contexto);
    case "soma":
      return lerValor(valor.esquerda, contexto) + lerValor(valor.direita, contexto);
  }
}

function resistenciaDaPorta(mundo: Mundo): number {
  const porta = mundo.casas.find((casa) => casa.tipo === "porta");
  return porta ? (porta.resistencia ?? 1) : 0;
}
