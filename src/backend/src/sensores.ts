import { BlocoNaoLiberado, type NomeSensor } from "./arvore.js";
import { revelaArmadilhas } from "./talentos.js";
import { bloqueiaPassagem, casaEm, girar, vizinha } from "./grade.js";
import type { Casa, Mundo, Personagem, TipoCasa } from "./tipos.js";

export function exigirSensorConsultavel(nome: NomeSensor, talento: string | null): void {
  if (nome === "armadilha_frente" && !revelaArmadilhas(talento)) {
    throw new BlocoNaoLiberado();
  }
}

export function lerSensor(nome: NomeSensor, personagem: Personagem, mundo: Mundo): boolean {
  const frente = casaEm(mundo, vizinha(personagem.posicao, personagem.olhar));
  const aqui = casaEm(mundo, personagem.posicao);
  const esquerda = casaEm(mundo, vizinha(personagem.posicao, girar(personagem.olhar, -1)));

  switch (nome) {
    case "parede_frente":
      return frente === null || frente.tipo === "parede";
    case "inimigo_frente":
      return eDoTipo(frente, "inimigo");
    case "armadilha_frente":
      return eDoTipo(frente, "armadilha");
    case "item_aqui":
      return eDoTipo(aqui, "item");
    case "destino":
      return eDoTipo(aqui, "destino");
    case "passagem_esquerda":
      return esquerda !== null && !bloqueiaPassagem(esquerda) && esquerda.tipo !== "inimigo";
  }
}

function eDoTipo(casa: Casa | null, tipo: TipoCasa): boolean {
  return casa?.tipo === tipo;
}
