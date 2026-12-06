import { MOVIMENTOS } from "./fase1.js";
import { sortear } from "./sorteio.js";
import type { BlocoLiberado, Casa, Fase, Personagem, Posicao } from "./tipos.js";

type Legenda = Readonly<Record<string, Casa>>;

interface Molde {
  id: string;
  linhas: string[];
  legenda?: Legenda;
  blocosLiberados: BlocoLiberado[];
  limiteDePassos: number;
  personagem?: Partial<Omit<Personagem, "posicao">>;
  temNeblina?: boolean;
}

const LEGENDA_BASE: Legenda = {
  ".": { tipo: "vazio" },
  P: { tipo: "vazio" },
  "#": { tipo: "parede" },
  D: { tipo: "destino" },
};

const BLOCOS_DA_FASE_3: BlocoLiberado[] = [...MOVIMENTOS, { tipo: "se" }, { tipo: "sensor", nome: "parede_frente" }];
const BLOCOS_DA_FASE_4: BlocoLiberado[] = [...BLOCOS_DA_FASE_3, { tipo: "senao" }];
const BLOCOS_DA_FASE_5: BlocoLiberado[] = [
  ...BLOCOS_DA_FASE_4,
  { tipo: "virar", sentido: "esquerda" },
  { tipo: "virar", sentido: "direita" },
  { tipo: "avancar" },
  { tipo: "enquanto" },
  { tipo: "nao" },
];
const BLOCOS_DA_FASE_6: BlocoLiberado[] = [
  ...BLOCOS_DA_FASE_5,
  { tipo: "atacar" },
  { tipo: "sensor", nome: "inimigo_frente" },
  { tipo: "sensor", nome: "destino" },
];
const BLOCOS_DA_FASE_7: BlocoLiberado[] = [...BLOCOS_DA_FASE_6, { tipo: "repetir" }];
const BLOCOS_DA_FASE_8: BlocoLiberado[] = [...BLOCOS_DA_FASE_7, { tipo: "rotina" }];
const BLOCOS_DA_FASE_9: BlocoLiberado[] = [
  ...BLOCOS_DA_FASE_8,
  { tipo: "pegar" },
  { tipo: "valor", nome: "vida" },
  { tipo: "valor", nome: "ataque" },
  { tipo: "valor", nome: "resistencia_porta" },
  { tipo: "comparacao", operador: ">=" },
];
const BLOCOS_DA_FASE_10: BlocoLiberado[] = [...BLOCOS_DA_FASE_9, { tipo: "usar" }, { tipo: "alforje_contem" }];
const BLOCOS_DA_FASE_11: BlocoLiberado[] = [
  ...BLOCOS_DA_FASE_10,
  { tipo: "valor", nome: "DANO_TALENTO" },
  { tipo: "soma" },
  { tipo: "sensor", nome: "armadilha_frente" },
];
const BLOCOS_DA_FASE_12: BlocoLiberado[] = [
  ...BLOCOS_DA_FASE_11,
  { tipo: "e" },
  { tipo: "ou" },
  { tipo: "comparacao", operador: "<=" },
  { tipo: "sensor", nome: "passagem_esquerda" },
  { tipo: "recuar" },
];

export const FASE_2: Fase = definirFase({
  id: "fase-2",
  linhas: ["P....", "####.", "####D"],
  blocosLiberados: [...MOVIMENTOS],
  limiteDePassos: 12,
});

export const FASE_3: Fase = definirFase({
  id: "fase-3",
  linhas: ["P..###", "##...D"],
  blocosLiberados: BLOCOS_DA_FASE_3,
  limiteDePassos: 12,
});

export function criarFase4(semente: number): Fase {
  return definirFase({
    id: "fase-4",
    linhas: ["P..GD#", "##...D"],
    legenda: { G: { tipo: "portao", aberto: sortear([true, false], semente) } },
    blocosLiberados: BLOCOS_DA_FASE_4,
    limiteDePassos: 12,
  });
}

export function criarFase5(semente: number): Fase {
  const comprimento = sortear([4, 7, 9], semente);
  return definirFase({
    id: "fase-5",
    linhas: [`P${".".repeat(comprimento)}#`, `${"#".repeat(comprimento)}D#`],
    blocosLiberados: BLOCOS_DA_FASE_5,
    limiteDePassos: 16,
    temNeblina: true,
  });
}

export function criarFase6(semente: number): Fase {
  const corredor = [..."P...D"];
  corredor[sortear([1, 2, 3], semente)] = "I";
  return definirFase({
    id: "fase-6",
    linhas: [corredor.join("")],
    legenda: { I: { tipo: "inimigo", resistencia: 1 } },
    blocosLiberados: BLOCOS_DA_FASE_6,
    limiteDePassos: 12,
  });
}

export const FASE_7: Fase = definirFase({
  id: "fase-7",
  linhas: ["######D", "####...", "##...##", "P..####"],
  blocosLiberados: BLOCOS_DA_FASE_7,
  limiteDePassos: 12,
});

export const FASE_8: Fase = definirFase({
  id: "fase-8",
  linhas: [".......", "P#.#.#D"],
  blocosLiberados: BLOCOS_DA_FASE_8,
  limiteDePassos: 30,
});

export const FASE_9: Fase = definirFase({
  id: "fase-9",
  linhas: ["###E.T", "P...##", "#S####"],
  legenda: {
    E: { tipo: "item", conteudo: "espada" },
    T: { tipo: "porta", resistencia: 3, liberaDestino: true },
    S: { tipo: "espinhos", dano: 2 },
  },
  blocosLiberados: BLOCOS_DA_FASE_9,
  limiteDePassos: 12,
  personagem: { vida: 5, ataque: 1 },
});

export function criarFase10(semente: number): Fase {
  const itens = ["tocha", "pedra", "pocao"];
  itens.splice(sortear([0, 1, 2, 3], semente), 0, "chave");
  return definirFase({
    id: "fase-10",
    linhas: ["P1234TD"],
    legenda: {
      ...Object.fromEntries(itens.map((conteudo, indice) => [`${indice + 1}`, { tipo: "item", conteudo }])),
      T: { tipo: "porta", resistencia: 5 },
    },
    blocosLiberados: BLOCOS_DA_FASE_10,
    limiteDePassos: 20,
    personagem: { capacidadeDoAlforje: 4 },
  });
}

export const FASE_11: Fase = definirFase({
  id: "fase-11",
  linhas: ["#...D", "P.A##", "..G.D"],
  legenda: {
    A: { tipo: "armadilha", dano: 1 },
    G: { tipo: "inimigo", resistencia: 2, dano: 1 },
  },
  blocosLiberados: BLOCOS_DA_FASE_11,
  limiteDePassos: 15,
});

export function criarFase12(semente: number): Fase {
  return definirFase({
    id: "fase-12",
    linhas: ["..##", ".PMG", "D.##"],
    legenda: {
      M: { tipo: "portao", aberto: sortear([true, false], semente) },
      G: { tipo: "inimigo", resistencia: 1, dano: 1 },
    },
    blocosLiberados: BLOCOS_DA_FASE_12,
    limiteDePassos: 15,
    personagem: { vida: 3 },
  });
}

function definirFase(molde: Molde): Fase {
  const { largura, altura, casas, inicio } = planta(molde.linhas, { ...LEGENDA_BASE, ...molde.legenda });
  return {
    id: molde.id,
    largura,
    altura,
    casas,
    blocosLiberados: molde.blocosLiberados.map((bloco) => ({ ...bloco })),
    inicio: { posicao: inicio, olhar: "leste", vida: 1, ataque: 1, alforje: [], ...molde.personagem },
    limiteDePassos: molde.limiteDePassos,
    condicaoDeVitoria: "chegar_no_destino",
    ...(molde.temNeblina ? { temNeblina: true } : {}),
  };
}

function planta(linhas: string[], legenda: Legenda) {
  const casas: Casa[] = [];
  const inicios: Posicao[] = [];

  for (const [y, linha] of linhas.entries()) {
    for (const [x, simbolo] of [...linha].entries()) {
      const casa = legenda[simbolo];
      if (casa === undefined) {
        throw new Error(`símbolo desconhecido na planta da fase: ${simbolo}`);
      }
      casas.push({ ...casa });
      if (simbolo === "P") {
        inicios.push({ x, y });
      }
    }
  }

  if (inicios.length !== 1) {
    throw new Error("a planta da fase precisa marcar um único início com P");
  }
  return { largura: linhas[0].length, altura: linhas.length, casas, inicio: inicios[0] };
}
