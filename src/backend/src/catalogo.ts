import { FASE_1 } from "./fase1.js";
import {
  FASE_2,
  FASE_3,
  FASE_7,
  FASE_8,
  FASE_9,
  FASE_11,
  criarFase4,
  criarFase5,
  criarFase6,
  criarFase10,
  criarFase12,
} from "./fases.js";
import { TEXTOS, type TextosDaFase } from "./textos.js";
import type { Fase } from "./tipos.js";

export interface FichaDaFase extends Fase, TextosDaFase {
  ordem: number;
  temNeblina: boolean;
}

type FabricaDeFase = (semente: number) => Fase;

const FABRICAS: ReadonlyMap<string, FabricaDeFase> = new Map([
  ["fase-1", () => FASE_1],
  ["fase-2", () => FASE_2],
  ["fase-3", () => FASE_3],
  ["fase-4", criarFase4],
  ["fase-5", criarFase5],
  ["fase-6", criarFase6],
  ["fase-7", () => FASE_7],
  ["fase-8", () => FASE_8],
  ["fase-9", () => FASE_9],
  ["fase-10", criarFase10],
  ["fase-11", () => FASE_11],
  ["fase-12", criarFase12],
]);

export const IDS_DO_CATALOGO: readonly string[] = [...FABRICAS.keys()];

export function faseDoCatalogo(id: string, semente: number): Fase | null {
  const fabrica = FABRICAS.get(id);
  return fabrica ? structuredClone(fabrica(semente)) : null;
}

export function montarCatalogo(semente: number): Fase[] {
  return [...FABRICAS.values()].map((fabrica) => structuredClone(fabrica(semente)));
}

export function fichaDaFase(fase: Fase): FichaDaFase {
  const indice = IDS_DO_CATALOGO.indexOf(fase.id);
  if (indice < 0) {
    throw new Error(`fase fora do catálogo: ${fase.id}`);
  }
  return { ...fase, ...TEXTOS[indice], ordem: indice + 1, temNeblina: fase.temNeblina ?? false };
}
