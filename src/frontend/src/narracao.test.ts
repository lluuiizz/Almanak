import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { mensagemVeredito } from './dadosFase1'
import { fraseDoPasso } from './narracao'
import type { NoPrograma } from './programa'
import type { Personagem } from './tipos'

const base: Personagem = { posicao: { x: 0, y: 0 }, olhar: 'leste', vida: 3, ataque: 1, alforje: [] }

describe('Narração de cada passo embaixo do mapa', () => {
  it('conta o bloco de ação ou a pergunta que está rodando', () => {
    const acao: NoPrograma = { id: 'a', tipo: 'acao', bloco: { tipo: 'avancar' } }
    const se: NoPrograma = {
      id: 's',
      tipo: 'se',
      ramos: [{ id: 'r', condicao: { tipo: 'sensor', sensor: 'parede_frente' }, corpo: [] }],
      senao: null,
    }
    const repetir: NoPrograma = { id: 'p', tipo: 'repetir', vezes: 3, corpo: [] }

    assert.equal(fraseDoPasso(acao, base, base), 'Avançar')
    assert.equal(fraseDoPasso(se, base, base), 'Pergunta: existe parede à frente?')
    assert.equal(fraseDoPasso(repetir, base, base), 'Repetir 3 vezes')
    assert.equal(fraseDoPasso(null, base, base), '')
  })

  it('destaca o que mudou no personagem: vida, ataque e alforje', () => {
    const pegar: NoPrograma = { id: 'g', tipo: 'acao', bloco: { tipo: 'pegar' } }

    assert.equal(fraseDoPasso(pegar, base, { ...base, vida: 1 }), 'Ai! Perdeu 2 de vida.')
    assert.equal(fraseDoPasso(pegar, base, { ...base, ataque: 3 }), 'Pegou! Ataque agora é 3.')
    assert.equal(fraseDoPasso(pegar, base, { ...base, alforje: ['chave'] }), 'Guardou chave no alforje.')
    assert.equal(fraseDoPasso(pegar, { ...base, alforje: ['chave'] }, base), 'Usou chave.')
  })

  it('avisa quando a porta abre ou o inimigo cai', () => {
    const atacar: NoPrograma = { id: 't', tipo: 'acao', bloco: { tipo: 'atacar' } }
    const comInimigo = [{ tipo: 'vazio' as const }, { tipo: 'inimigo' as const, resistencia: 2 }]
    const semInimigo = [{ tipo: 'vazio' as const }, { tipo: 'vazio' as const }]
    const portaFechada = [{ tipo: 'porta' as const, resistencia: 3 }]
    const portaAberta = [{ tipo: 'destino' as const }]

    assert.equal(fraseDoPasso(atacar, base, base, comInimigo, semInimigo), 'Inimigo derrotado!')
    assert.equal(fraseDoPasso(atacar, base, base, portaFechada, portaAberta), 'A porta abriu!')
    assert.equal(fraseDoPasso(atacar, base, base, comInimigo, comInimigo), 'Atacar')
  })

  it('usar a chave na porta conta que a porta abriu', () => {
    const usarChave: NoPrograma = { id: 'u', tipo: 'acao', bloco: { tipo: 'usar', item: 'chave' } }
    const portaFechada = [{ tipo: 'porta' as const, resistencia: 5 }]
    const portaAberta = [{ tipo: 'porta' as const, resistencia: 5, aberto: true }]

    assert.equal(
      fraseDoPasso(usarChave, { ...base, alforje: ['chave'] }, base, portaFechada, portaAberta),
      'A porta abriu!',
    )
  })

  it('escreve o nome do item com acento', () => {
    const pegar: NoPrograma = { id: 'g', tipo: 'acao', bloco: { tipo: 'pegar' } }

    assert.equal(fraseDoPasso(pegar, base, { ...base, alforje: ['pocao'] }), 'Guardou poção no alforje.')
  })

  it('a mensagem de vitória não fala de uma fase específica', () => {
    const vitoria = mensagemVeredito('vitoria', false)
    assert.equal(vitoria.tom, 'sucesso')
    assert.equal(vitoria.detalhe.includes('dois passos'), false)
  })
})
