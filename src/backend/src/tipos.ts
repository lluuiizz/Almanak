import type { NomeSensor, NoPrograma, OperadorComparacao } from "./arvore.js";

export type Direcao = "norte" | "leste" | "sul" | "oeste";

export type TipoCasa =
  | "vazio"
  | "parede"
  | "portao"
  | "destino"
  | "inimigo"
  | "item"
  | "bau"
  | "porta"
  | "portao"
  | "espinhos"
  | "armadilha";

export interface Casa {
  tipo: TipoCasa;
  marco?: boolean;
  aberto?: boolean;
  resistencia?: number;
  dano?: number;
  conteudo?: string;
  liberaDestino?: boolean;
  aberto?: boolean;
}

export interface Posicao {
  x: number;
  y: number;
}

export interface Personagem {
  posicao: Posicao;
  olhar: Direcao;
  vida: number;
  ataque: number;
  alforje: string[];
  capacidadeDoAlforje?: number;
  mao?: string | null;
}

export type Bloco =
  | { tipo: "mover"; direcao: "esquerda" | "direita" | "cima" | "baixo" }
  | { tipo: "virar"; sentido: "esquerda" | "direita" }
  | { tipo: "avancar" }
  | { tipo: "recuar" }
  | { tipo: "atacar" }
  | { tipo: "pegar" }
  | { tipo: "usar"; item?: string }
  | { tipo: "equipar"; item?: string };

export type BlocoLiberado =
  | Bloco
  | { tipo: "se" }
  | { tipo: "senao" }
  | { tipo: "enquanto" }
  | { tipo: "nao" }
  | { tipo: "e" }
  | { tipo: "ou" }
  | { tipo: "repetir" }
  | { tipo: "rotina" }
  | { tipo: "valor"; nome: string }
  | { tipo: "comparacao"; operador: OperadorComparacao }
  | { tipo: "alforje_contem" }
  | { tipo: "soma" }
  | { tipo: "sensor"; nome: NomeSensor };

export type NomeSensorCatalogo =
  | "parede_frente"
  | "inimigo_frente"
  | "item_aqui"
  | "destino"
  | "armadilha_frente";

export type BlocoLiberado =
  | Bloco
  | { tipo: "se" }
  | { tipo: "sensor"; nome: NomeSensorCatalogo };

export type Veredito =
  | "sem_vitoria"
  | "vitoria"
  | "parede"
  | "inimigo"
  | "vida_zerada"
  | "limite_de_passos";

export type Caminho = (number | "entao" | "senao" | "senaoSe" | "corpo")[];

export type RamoEscolhido =
  | { tipo: "entao" }
  | { tipo: "senaoSe"; indice: number }
  | { tipo: "senao" }
  | { tipo: "nenhum" };

export type Evento =
  | { tipo: "acao"; caminho: Caminho; bloco: Bloco; personagem: Personagem; veredito: Veredito }
  | { tipo: "ramo"; caminho: Caminho; bloco: NoPrograma; ramo: RamoEscolhido; personagem: Personagem; veredito: Veredito }
  | {
      tipo: "laco";
      caminho: Caminho;
      bloco: NoPrograma;
      volta: number;
      situacao: SituacaoDoLaco;
      personagem: Personagem;
      veredito: Veredito;
    }
  | EventoDeChamada;

export type EventoDeChamada = {
  tipo: "chamada";
  caminho: Caminho;
  bloco: NoPrograma;
  rotina: string;
  personagem: Personagem;
  veredito: Veredito;
};

export type SituacaoDoLaco = "recomecou" | "terminou" | "interrompido";

export type Aviso = "repeticao_sem_fim";

export interface Fase {
  id: string;
  largura: number;
  altura: number;
  casas: Casa[];
  blocosLiberados: BlocoLiberado[];
  inicio: Personagem;
  limiteDePassos: number;
  condicaoDeVitoria: "chegar_no_destino";
  enunciado?: string;
  dica?: string | null;
  temNeblina?: boolean;
}

export interface Mundo {
  largura: number;
  altura: number;
  casas: Casa[];
}

export interface Tentativa extends Mundo {
  semente: number;
  faseId: string;
  inicio: Personagem;
  limiteDePassos: number;
  programa: NoPrograma[];
  talento?: string | null;
  temNeblina?: boolean;
}

export interface Progresso {
  fasesConcluidas: string[];
  talento: string | null;
}

export interface Resultado {
  eventos: Evento[];
  veredito: Veredito;
  personagem: Personagem;
  programa: NoPrograma[];
  aviso?: Aviso;
}
