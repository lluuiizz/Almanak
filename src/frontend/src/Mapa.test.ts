import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { normalizarTentativa } from './apiFases'
import {
  casaVisivelNaNeblina,
  ehCasaAtualOuVizinha,
  faseMostraOlhar,
  obterRepresentacaoCasa,
  tentativaTemNeblina,
} from './Mapa'
import { casasDepoisDoEvento, casasVisiveis } from './reproducao'
import type { Bloco, Casa, Personagem } from './tipos'

describe('Mapa desenhado (Issue #23)', () => {
  it('cada tipo de casa tem uma representação distinta (chave visual, classe CSS, ícone e rótulo)', () => {
    const casos: Array<{ nome: string; casa: Casa; temJogador: boolean }> = [
      { nome: 'jogador', casa: { tipo: 'vazio' }, temJogador: true },
      { nome: 'marco', casa: { tipo: 'vazio', marco: true }, temJogador: false },
      { nome: 'destino', casa: { tipo: 'destino' }, temJogador: false },
      { nome: 'parede', casa: { tipo: 'parede' }, temJogador: false },
      { nome: 'portao', casa: { tipo: 'portao', aberto: false }, temJogador: false },
      { nome: 'inimigo', casa: { tipo: 'inimigo' }, temJogador: false },
      { nome: 'bau', casa: { tipo: 'bau', conteudo: 'espada' }, temJogador: false },
      { nome: 'porta', casa: { tipo: 'porta', resistencia: 3 }, temJogador: false },
      { nome: 'espinhos', casa: { tipo: 'espinhos', dano: 2 }, temJogador: false },
      { nome: 'armadilha', casa: { tipo: 'armadilha', dano: 2 }, temJogador: false },
    ]

    const representacoes = casos.map((c) =>
      obterRepresentacaoCasa(c.casa, { temJogador: c.temJogador, ehInicio: false }),
    )

    const chaves = new Set(representacoes.map((r) => r.chaveVisual))
    const classes = new Set(representacoes.map((r) => r.classeCss))
    const icones = new Set(representacoes.map((r) => r.icone))
    const rotulos = new Set(representacoes.map((r) => r.rotulo))

    assert.equal(chaves.size, casos.length, 'Todas as chaves visuais devem ser distintas')
    assert.equal(classes.size, casos.length, 'Todas as classes CSS devem ser distintas')
    assert.equal(icones.size, casos.length, 'Todos os ícones devem ser distintos')
    assert.equal(rotulos.size, casos.length, 'Todos os rótulos devem ser distintos')
  })

  it('o olhar do personagem aparece a partir da fase em que virar existe', () => {
    // Fase 1 só tem mover cardeal -> olhar não aparece
    assert.equal(faseMostraOlhar({ ordem: 1, blocosLiberados: [] }), false)
    assert.equal(
      faseMostraOlhar([
        { tipo: 'mover', direcao: 'direita' },
        { tipo: 'mover', direcao: 'baixo' },
      ]),
      false,
    )

    // A partir da fase em que virar existe (ex: Fase 3, 4, 5, 9), o olhar aparece
    assert.equal(faseMostraOlhar({ ordem: 3, blocosLiberados: [] }), true)
    assert.equal(
      faseMostraOlhar([
        { tipo: 'avancar' },
        { tipo: 'virar', sentido: 'direita' },
      ]),
      true,
    )
  })

  it('na fase 5 só a casa atual e as vizinhas ficam visíveis; o resto permanece encoberto enquanto o personagem não se aproxima', () => {
    assert.equal(tentativaTemNeblina('fase-1'), false)
    assert.equal(tentativaTemNeblina('fase-5'), true)

    const posJogador = { x: 0, y: 0 }

    // Casa atual (0,0) e vizinhas diretas (1,0) e (0,1) visíveis
    assert.equal(ehCasaAtualOuVizinha(posJogador, { x: 0, y: 0 }), true)
    assert.equal(ehCasaAtualOuVizinha(posJogador, { x: 1, y: 0 }), true)
    assert.equal(ehCasaAtualOuVizinha(posJogador, { x: 0, y: 1 }), true)
    assert.equal(casaVisivelNaNeblina(posJogador, { x: 0, y: 0 }, true), true)
    assert.equal(casaVisivelNaNeblina(posJogador, { x: 1, y: 0 }, true), true)

    // Casas distantes permanecem encobertas
    assert.equal(casaVisivelNaNeblina(posJogador, { x: 2, y: 0 }, true), false)
    assert.equal(casaVisivelNaNeblina(posJogador, { x: 3, y: 0 }, true), false)
    assert.equal(casaVisivelNaNeblina(posJogador, { x: 1, y: 1 }, true), false)

    // Quando o personagem avança para (2,0), (2,0) e (3,0) passam a ficar visíveis
    const novaPos = { x: 2, y: 0 }
    assert.equal(casaVisivelNaNeblina(novaPos, { x: 2, y: 0 }, true), true)
    assert.equal(casaVisivelNaNeblina(novaPos, { x: 3, y: 0 }, true), true)
    assert.equal(casaVisivelNaNeblina(novaPos, { x: 4, y: 0 }, true), false)
  })

  it('o mapa da tentativa aberta é o estado devolvido pelo servidor, inclusive depois do sorteio', () => {
    const fase = { casas: [{ tipo: 'portao', aberto: false }], largura: 1, altura: 1 }
    const recebida = normalizarTentativa(
      {
        semente: 99,
        estadoInicial: { largura: 2, altura: 1, casas: [{ tipo: 'portao', aberto: true }, { tipo: 'destino' }] },
      },
      fase as never,
    )
    assert.equal(recebida.semente, 99)
    assert.equal(recebida.largura, 2)
    assert.deepEqual(recebida.casas, [{ tipo: 'portao', aberto: true }, { tipo: 'destino' }])
  })

  it('a armadilha só aparece para quem tem Olhar atento', () => {
    const casas: Casa[] = [{ tipo: 'armadilha', dano: 1 }, { tipo: 'destino' }]
    assert.deepEqual(casasVisiveis(casas, 'olhar_atento'), casas)
    assert.equal(casasVisiveis(casas, 'pulso_firme')[0].tipo, 'vazio')
    assert.equal(casasVisiveis(casas, null)[0].tipo, 'vazio')
  })

  it('a animação redesenha o guarda derrotado, o baú pego e a porta aberta', () => {
    const p: Personagem = { posicao: { x: 0, y: 0 }, olhar: 'leste', vida: 1, ataque: 1, alforje: [] }
    const depois = (casa0: Casa, casa1: Casa, bloco: Bloco, talento: string | null = null, a = p, d = a) =>
      casasDepoisDoEvento(
        { largura: 2, altura: 1, casas: [casa0, casa1] },
        a,
        { bloco, personagem: d, veredito: 'sem_vitoria' },
        talento,
      )
    const vazio: Casa = { tipo: 'vazio' }
    const guarda: Casa = { tipo: 'inimigo', resistencia: 2 }
    assert.equal(depois(vazio, guarda, { tipo: 'atacar' })[1].resistencia, 1)
    assert.equal(depois(vazio, guarda, { tipo: 'atacar' }, 'pulso_firme')[1].tipo, 'vazio')

    const bau: Casa = { tipo: 'item', conteudo: 'chave' }
    assert.equal(depois(bau, vazio, { tipo: 'pegar' })[0].tipo, 'vazio')
    const cheio = { ...p, capacidadeDoAlforje: 1, alforje: ['pedra'] }
    assert.equal(depois(bau, vazio, { tipo: 'pegar' }, null, cheio)[0].tipo, 'item')

    const porta: Casa = { tipo: 'porta', resistencia: 3, liberaDestino: true }
    assert.equal(depois(vazio, porta, { tipo: 'atacar' })[1].tipo, 'porta')
    assert.equal(depois(vazio, porta, { tipo: 'atacar' }, null, { ...p, ataque: 3 })[1].tipo, 'destino')
    const comChave = { ...p, alforje: ['chave'] }
    assert.equal(depois(vazio, porta, { tipo: 'usar', item: 'chave' }, null, comChave, p)[1].tipo, 'destino')
    assert.equal(depois(vazio, porta, { tipo: 'usar', item: 'chave' })[1].tipo, 'porta')
  })
})
