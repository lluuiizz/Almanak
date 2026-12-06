import { bloqueiaPassagem, casaEm, girar, trocarCasa, vizinha } from "./grade.js";
import { danoDoItem } from "./itens.js";
import { danoDoTalento } from "./talentos.js";
import type { Bloco, Casa, Direcao, Mundo, Personagem, Posicao, Veredito } from "./tipos.js";

export interface Estado {
  readonly personagem: Personagem;
  readonly mundo: Mundo;
  readonly itemDaVez?: string;
  readonly talento: string | null;
}

const MOVIMENTO_PARA_OLHAR = {
  cima: "norte",
  direita: "leste",
  baixo: "sul",
  esquerda: "oeste",
} as const;

export function aplicarAcao(bloco: Bloco, estado: Estado): Veredito | undefined {
  switch (bloco.tipo) {
    case "mover":
      return andar(estado, MOVIMENTO_PARA_OLHAR[bloco.direcao]);
    case "virar":
      estado.personagem.olhar = girar(estado.personagem.olhar, bloco.sentido === "direita" ? 1 : -1);
      return undefined;
    case "avancar":
      return andar(estado, estado.personagem.olhar);
    case "recuar":
      return andar(estado, girar(estado.personagem.olhar, 2));
    case "atacar":
      atacar(estado);
      return undefined;
    case "pegar":
      pegar(estado);
      return undefined;
    case "usar":
      usar(estado, bloco.item ?? estado.itemDaVez);
      return undefined;
    case "equipar":
      equipar(estado, bloco.item ?? estado.itemDaVez);
      return undefined;
  }
}

export function forcaDoAtaque(personagem: Personagem, talento: string | null): number {
  return personagem.ataque + danoDoItem(personagem.mao) + danoDoTalento(talento);
}

function andar({ personagem, mundo }: Estado, direcao: Direcao): Veredito | undefined {
  personagem.olhar = direcao;
  const alvo = vizinha(personagem.posicao, direcao);
  const casa = casaEm(mundo, alvo);

  if (casa === null || bloqueiaPassagem(casa)) {
    return "parede";
  }
  if (casa.tipo === "inimigo") {
    return "inimigo";
  }

  personagem.posicao = alvo;
  if (casa.tipo === "destino") {
    return "vitoria";
  }
  if (casa.tipo === "espinhos" || casa.tipo === "armadilha") {
    personagem.vida -= casa.dano ?? 1;
  }
  return undefined;
}

function atacar({ personagem, mundo, talento }: Estado): void {
  const alvo = vizinha(personagem.posicao, personagem.olhar);
  const casa = casaEm(mundo, alvo);
  const forca = forcaDoAtaque(personagem, talento);

  if (casa?.tipo === "inimigo") {
    golpearInimigo(personagem, mundo, alvo, casa, forca);
  } else if (casa?.tipo === "porta" && forca >= (casa.resistencia ?? 1)) {
    abrirPorta(mundo, alvo, casa);
  }
}

function golpearInimigo(personagem: Personagem, mundo: Mundo, posicao: Posicao, inimigo: Casa, forca: number): void {
  const restante = (inimigo.resistencia ?? 1) - forca;
  if (restante <= 0) {
    trocarCasa(mundo, posicao, { tipo: "vazio" });
    return;
  }
  trocarCasa(mundo, posicao, { ...inimigo, resistencia: restante });
  personagem.vida -= inimigo.dano ?? 0;
}

export function abrirPorta(mundo: Mundo, posicao: Posicao, porta: Casa): void {
  trocarCasa(mundo, posicao, { tipo: porta.liberaDestino ? "destino" : "vazio" });
}

function pegar({ personagem, mundo }: Estado): void {
  const casa = casaEm(mundo, personagem.posicao);
  if (casa?.tipo !== "item" || !casa.conteudo) {
    return;
  }

  if (personagem.capacidadeDoAlforje === undefined) {
    personagem.ataque += danoDoItem(casa.conteudo);
  } else if (personagem.alforje.length < personagem.capacidadeDoAlforje) {
    personagem.alforje.push(casa.conteudo);
  } else {
    return;
  }
  trocarCasa(mundo, personagem.posicao, { tipo: "vazio" });
}

function usar({ personagem, mundo }: Estado, item: string | undefined): void {
  const indice = item === undefined ? -1 : personagem.alforje.indexOf(item);
  if (indice < 0 || item !== "chave") {
    return;
  }

  const alvo = vizinha(personagem.posicao, personagem.olhar);
  const casa = casaEm(mundo, alvo);
  if (casa?.tipo !== "porta") {
    return;
  }
  abrirPorta(mundo, alvo, casa);
  personagem.alforje.splice(indice, 1);
}

function equipar({ personagem }: Estado, item: string | undefined): void {
  if (item !== undefined && personagem.alforje.includes(item)) {
    personagem.mao = item;
  }
}
