import type { Casa, Direcao, Mundo, Posicao } from "./tipos.js";

const ORDEM: Direcao[] = ["norte", "leste", "sul", "oeste"];

const PASSO: Record<Direcao, Posicao> = {
  norte: { x: 0, y: -1 },
  leste: { x: 1, y: 0 },
  sul: { x: 0, y: 1 },
  oeste: { x: -1, y: 0 },
};

export function vizinha(posicao: Posicao, direcao: Direcao): Posicao {
  const delta = PASSO[direcao];
  return { x: posicao.x + delta.x, y: posicao.y + delta.y };
}

export function dentro(mundo: Mundo, posicao: Posicao): boolean {
  return posicao.x >= 0 && posicao.y >= 0 && posicao.x < mundo.largura && posicao.y < mundo.altura;
}

export function casaEm(mundo: Mundo, posicao: Posicao): Casa | null {
  return dentro(mundo, posicao) ? mundo.casas[posicao.y * mundo.largura + posicao.x] : null;
}

export function trocarCasa(mundo: Mundo, posicao: Posicao, casa: Casa): void {
  mundo.casas[posicao.y * mundo.largura + posicao.x] = casa;
}

export function copiarMundo(mundo: Mundo): Mundo {
  return { largura: mundo.largura, altura: mundo.altura, casas: mundo.casas.map((casa) => ({ ...casa })) };
}

export function girar(olhar: Direcao, giro: number): Direcao {
  return ORDEM[(ORDEM.indexOf(olhar) + giro + ORDEM.length) % ORDEM.length];
}

export function eParede(casa: Casa | null): boolean {
  return casa === null || casa.tipo === "parede" || (casa.tipo === "portao" && !casa.aberto);
}

export function bloqueiaPassagem(casa: Casa): boolean {
  return eParede(casa) || casa.tipo === "porta";
}
