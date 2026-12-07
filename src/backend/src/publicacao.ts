import { APRESENTACAO_DAS_FASES } from "./apresentacao.js";
import { faseDoCatalogo, montarCatalogo } from "./catalogo.js";
import type { FaseRegistro, Repositorio } from "./repositorio.js";
import type { Fase } from "./tipos.js";

export function fasesPublicadas(): FaseRegistro[] {
  return montarCatalogo(1).map(registroDaFase);
}

export async function publicarCatalogo(repo: Repositorio): Promise<void> {
  for (const fase of fasesPublicadas()) {
    await repo.salvarFase(fase);
  }
}

export function faseSorteada(fase: FaseRegistro, semente: number): FaseRegistro {
  const sorteada = faseDoCatalogo(fase.id, semente);
  if (!sorteada) {
    return fase;
  }
  return {
    ...fase,
    largura: sorteada.largura,
    altura: sorteada.altura,
    casas: sorteada.casas,
    inicio: sorteada.inicio,
    limiteDePassos: sorteada.limiteDePassos,
  };
}

function registroDaFase(fase: Fase): FaseRegistro {
  const apresentacao = APRESENTACAO_DAS_FASES[fase.id];
  if (!apresentacao) {
    throw new Error(`fase sem apresentação: ${fase.id}`);
  }
  return {
    id: fase.id,
    ...apresentacao,
    largura: fase.largura,
    altura: fase.altura,
    limiteDePassos: fase.limiteDePassos,
    temNeblina: fase.temNeblina ?? false,
    condicaoDeVitoria: fase.condicaoDeVitoria,
    inicio: fase.inicio,
    casas: fase.casas,
    blocosLiberados: fase.blocosLiberados,
  };
}
