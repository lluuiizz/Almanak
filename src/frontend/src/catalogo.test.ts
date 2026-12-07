import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { montarCatalogo } from '../../backend/src/catalogo'
import { itensDaPaletaDeBlocosLiberados, normalizarFase } from './apiFases'

/** Paleta que a tela mostra para cada fase do catálogo do servidor, em ordem. */
const paletas = montarCatalogo(1).map((fase) => {
  const { blocosLiberados, caixasLiberadas, condicoesLiberadas } = normalizarFase(fase)
  return itensDaPaletaDeBlocosLiberados(blocosLiberados, caixasLiberadas, condicoesLiberadas)
})

function primeiraFaseCom(tipo: string): number {
  return (
    1 +
    paletas.findIndex((itens) =>
      itens.some(
        (item) =>
          (item.categoria === 'acao' && item.bloco.tipo === tipo) ||
          (item.categoria === 'caixa' && item.caixa === tipo) ||
          (item.categoria === 'condicao' && item.condicao.tipo === tipo),
      ),
    )
  )
}

describe('Paleta por fase, a partir do catálogo do servidor', () => {
  it('cada bloco aparece só a partir da fase que o introduz', () => {
    const esperado = {
      mover: 1,
      se: 3,
      sensor: 3,
      senao: 4,
      enquanto: 5,
      nao: 5,
      virar: 5,
      avancar: 5,
      atacar: 6,
      repetir: 7,
      rotina: 8,
      pegar: 9,
      comparacao: 9,
      usar: 10,
      alforje_contem: 10,
      e: 12,
      ou: 12,
      recuar: 12,
    }
    for (const [tipo, ordem] of Object.entries(esperado)) {
      assert.equal(primeiraFaseCom(tipo), ordem, tipo)
    }
  })

  it('as fases 1 e 2 não têm bloco de decisão', () => {
    for (const itens of paletas.slice(0, 2)) {
      assert.ok(itens.every((item) => item.categoria === 'acao' && item.bloco.tipo === 'mover'))
    }
  })
})
