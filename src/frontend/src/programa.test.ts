import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  LISTA_RAIZ,
  adicionarSenaoSe,
  alternarSenao,
  contarBlocos,
  criarNo,
  definirCondicao,
  inserirNo,
  listaCorpoId,
  listaSenaoId,
  moverNo,
  paraArvore,
  perguntasVazias,
  podeEncaixar,
  proximoEncaixeVazio,
  removerRamo,
  type NoEnquanto,
  type NoPrograma,
  type NoSe,
} from './programa'
import type { Condicao, Instrucao } from './tipos'

const avancar = criarNo({ categoria: 'acao', bloco: { tipo: 'avancar' } })
const paredeFrente: Condicao = { tipo: 'sensor', nome: 'parede_frente' }
const naoParede: Condicao = { tipo: 'nao', operando: paredeFrente }

function novaAcao(bloco: Parameters<typeof criarNo>[0] & { categoria: 'acao' }) {
  return criarNo(bloco)
}

function novoSe(): NoSe {
  return criarNo({ categoria: 'caixa', caixa: 'se' }) as NoSe
}

function novoEnquanto(): NoEnquanto {
  return criarNo({ categoria: 'caixa', caixa: 'enquanto' }) as NoEnquanto
}

describe('Programador em árvore (blocos-caixa)', () => {
  it('um bloco-caixa tem a pergunta no cabeçalho e o corpo como lista própria', () => {
    const enquanto = novoEnquanto()
    let arvore: NoPrograma[] = inserirNo([], LISTA_RAIZ, 0, enquanto)
    arvore = definirCondicao(arvore, enquanto.id, naoParede)
    arvore = inserirNo(arvore, listaCorpoId(enquanto.id), 0, avancar)

    assert.deepEqual(paraArvore(arvore), [
      { tipo: 'enquanto', pergunta: naoParede, corpo: [{ tipo: 'avancar' }] },
    ])
  })

  it('se tem ramos então, senão se e senão', () => {
    const se = novoSe()
    let arvore: NoPrograma[] = inserirNo([], LISTA_RAIZ, 0, se)
    arvore = adicionarSenaoSe(arvore, se.id)
    arvore = alternarSenao(arvore, se.id)

    const atual = arvore[0] as NoSe
    assert.equal(atual.ramos.length, 2, 'então + senão se')
    assert.deepEqual(atual.senao, [], 'senão presente')

    const [entao, senaoSe] = atual.ramos
    arvore = definirCondicao(arvore, entao.id, { tipo: 'sensor', nome: 'inimigo_frente' })
    arvore = definirCondicao(arvore, senaoSe.id, paredeFrente)
    arvore = inserirNo(arvore, entao.id, 0, novaAcao({ categoria: 'acao', bloco: { tipo: 'atacar' } }))
    arvore = inserirNo(
      arvore,
      senaoSe.id,
      0,
      novaAcao({ categoria: 'acao', bloco: { tipo: 'virar', sentido: 'esquerda' } }),
    )
    arvore = inserirNo(arvore, listaSenaoId(se.id), 0, avancar)

    assert.deepEqual(paraArvore(arvore), [
      {
        tipo: 'se',
        pergunta: { tipo: 'sensor', nome: 'inimigo_frente' },
        entao: [{ tipo: 'atacar' }],
        senaoSe: [{ pergunta: paredeFrente, entao: [{ tipo: 'virar', sentido: 'esquerda' }] }],
        senao: [{ tipo: 'avancar' }],
      },
    ])

    // O ramo então não pode ser removido; um senão se pode.
    assert.equal((removerRamo(arvore, se.id, entao.id)[0] as NoSe).ramos.length, 2)
    assert.equal((removerRamo(arvore, se.id, senaoSe.id)[0] as NoSe).ramos.length, 1)
    // O senão pode ser retirado.
    assert.equal((alternarSenao(arvore, se.id)[0] as NoSe).senao, null)
  })

  it('sensor ou comparação só encaixa na pergunta; ações e caixas só no corpo', () => {
    assert.equal(podeEncaixar('condicao', 'pergunta'), true)
    assert.equal(podeEncaixar('condicao', 'corpo'), false)
    assert.equal(podeEncaixar('acao', 'corpo'), true)
    assert.equal(podeEncaixar('acao', 'pergunta'), false)
    assert.equal(podeEncaixar('caixa', 'corpo'), true)
    assert.equal(podeEncaixar('caixa', 'pergunta'), false)
    assert.throws(() => criarNo({ categoria: 'condicao', condicao: paredeFrente }), /pergunta/)

    // definirCondicao só afeta perguntas: um id de lista de corpo ou de ação não muda nada.
    const arvore = inserirNo([], LISTA_RAIZ, 0, avancar)
    assert.deepEqual(definirCondicao(arvore, avancar.id, paredeFrente), arvore)
  })

  it('caixas podem conter outras caixas, como um se dentro de um enquanto', () => {
    const enquanto = novoEnquanto()
    const se = novoSe()
    let arvore: NoPrograma[] = inserirNo([], LISTA_RAIZ, 0, enquanto)
    arvore = definirCondicao(arvore, enquanto.id, {
      tipo: 'nao',
      operando: { tipo: 'sensor', nome: 'destino' },
    })
    arvore = inserirNo(arvore, listaCorpoId(enquanto.id), 0, se)
    arvore = definirCondicao(arvore, se.ramos[0].id, paredeFrente)
    arvore = alternarSenao(arvore, se.id)
    arvore = inserirNo(
      arvore,
      se.ramos[0].id,
      0,
      novaAcao({ categoria: 'acao', bloco: { tipo: 'virar', sentido: 'esquerda' } }),
    )
    arvore = inserirNo(arvore, listaSenaoId(se.id), 0, avancar)

    assert.equal(contarBlocos(arvore), 4)
    assert.equal(perguntasVazias(arvore), 0)
    const enviada = paraArvore(arvore)
    assert.equal(enviada[0].tipo, 'enquanto')
    assert.equal((enviada[0] as { corpo: Instrucao[] }).corpo[0].tipo, 'se')

    // Uma caixa não pode ser movida para dentro de si mesma.
    assert.deepEqual(moverNo(arvore, enquanto.id, listaSenaoId(se.id), 0), arvore)
    // Mas a ação pode sair do senão para a raiz.
    const movida = moverNo(arvore, avancar.id, LISTA_RAIZ, 1)
    assert.equal(movida.length, 2)
    assert.equal(movida[1].id, avancar.id)
  })

  it('os encaixes de e/ou/não são preenchidos um a um', () => {
    const se = novoSe()
    const id = se.ramos[0].id
    let arvore = inserirNo([], LISTA_RAIZ, 0, se)
    arvore = definirCondicao(arvore, id, { tipo: 'e', esquerda: null, direita: null })
    assert.equal(perguntasVazias(arvore), 2)
    arvore = definirCondicao(arvore, `${id}/esquerda`, { tipo: 'nao', operando: null })
    assert.equal(proximoEncaixeVazio(arvore, id), `${id}/esquerda/operando`)
    arvore = definirCondicao(arvore, `${id}/esquerda/operando`, paredeFrente)
    arvore = definirCondicao(arvore, `${id}/direita`, paredeFrente)
    assert.equal(perguntasVazias(arvore), 0)
    assert.deepEqual((arvore[0] as NoSe).ramos[0].condicao, {
      tipo: 'e',
      esquerda: naoParede,
      direita: paredeFrente,
    })
  })
})
