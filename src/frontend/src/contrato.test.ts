import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { eventosDoContrato, paraContrato } from './contrato'
import type { Instrucao } from './tipos'

describe('Tradução da árvore da tela para o contrato da API', () => {
  it('traduz se com senão se e senão, sensores e comparação para o formato do servidor', () => {
    const programa: Instrucao[] = [
      {
        tipo: 'se',
        ref: 'se-1',
        ramos: [
          { condicao: { tipo: 'sensor', sensor: 'cheguei_destino' }, corpo: [{ tipo: 'avancar' }] },
          {
            condicao: { tipo: 'comparacao', esquerda: 'ataque', operador: '>=', direita: 'resistencia_porta' },
            corpo: [{ tipo: 'atacar' }],
          },
        ],
        senao: [{ tipo: 'virar', sentido: 'esquerda' }],
      },
    ]

    const { programa: traduzido } = paraContrato(programa)

    assert.deepEqual(traduzido, [
      {
        tipo: 'se',
        pergunta: { tipo: 'sensor', nome: 'destino' },
        entao: [{ tipo: 'avancar' }],
        senaoSe: [
          {
            pergunta: {
              tipo: 'comparacao',
              operador: '>=',
              esquerda: { tipo: 'valor', nome: 'ataque' },
              direita: { tipo: 'valor', nome: 'resistencia_porta' },
            },
            entao: [{ tipo: 'atacar' }],
          },
        ],
        senao: [{ tipo: 'virar', sentido: 'esquerda' }],
      },
    ])
  })

  it('traduz não, e, ou, alforje e número na comparação, e omite senão ausente', () => {
    const programa: Instrucao[] = [
      {
        tipo: 'enquanto',
        condicao: { tipo: 'nao', condicao: { tipo: 'sensor', sensor: 'cheguei_destino' } },
        corpo: [
          {
            tipo: 'se',
            ramos: [
              {
                condicao: {
                  tipo: 'ou',
                  esquerda: { tipo: 'alforje_contem', item: 'chave' },
                  direita: {
                    tipo: 'e',
                    esquerda: { tipo: 'sensor', sensor: 'inimigo_frente' },
                    direita: { tipo: 'comparacao', esquerda: 'vida', operador: '<=', direita: 2 },
                  },
                },
                corpo: [{ tipo: 'recuar' }],
              },
            ],
            senao: null,
          },
        ],
      },
    ]

    const { programa: traduzido } = paraContrato(programa)

    assert.deepEqual(traduzido, [
      {
        tipo: 'enquanto',
        pergunta: { tipo: 'nao', operando: { tipo: 'sensor', nome: 'destino' } },
        corpo: [
          {
            tipo: 'se',
            pergunta: {
              tipo: 'ou',
              esquerda: { tipo: 'alforje_contem', item: 'chave' },
              direita: {
                tipo: 'e',
                esquerda: { tipo: 'sensor', nome: 'inimigo_frente' },
                direita: {
                  tipo: 'comparacao',
                  operador: '<=',
                  esquerda: { tipo: 'valor', nome: 'vida' },
                  direita: { tipo: 'numero', valor: 2 },
                },
              },
            },
            entao: [{ tipo: 'recuar' }],
          },
        ],
      },
    ])
  })

  it('traduz rotina, chamar, repetir e usar sem levar o ref ao servidor', () => {
    const programa: Instrucao[] = [
      { tipo: 'rotina', nome: 'contornar', ref: 'r-1', corpo: [{ tipo: 'avancar', ref: 'a-1' }] },
      { tipo: 'repetir', vezes: 3, ref: 'rep-1', corpo: [{ tipo: 'chamar', nome: 'contornar', ref: 'c-1' }] },
      { tipo: 'usar', item: 'chave', ref: 'u-1' },
    ]

    const { programa: traduzido } = paraContrato(programa)

    assert.deepEqual(traduzido, [
      { tipo: 'rotina', nome: 'contornar', corpo: [{ tipo: 'avancar' }] },
      { tipo: 'repetir', vezes: 3, corpo: [{ tipo: 'chamar', nome: 'contornar' }] },
      { tipo: 'usar', item: 'chave' },
    ])
  })

  it('recusa pergunta com encaixe vazio', () => {
    assert.throws(() =>
      paraContrato([
        {
          tipo: 'enquanto',
          condicao: { tipo: 'e', esquerda: { tipo: 'sensor', sensor: 'parede_frente' }, direita: null },
          corpo: [],
        },
      ]),
    )
  })

  it('devolve o ref do bloco de cada evento pelo caminho e mantém as casas', () => {
    const programa: Instrucao[] = [
      {
        tipo: 'se',
        ref: 'se-1',
        ramos: [{ condicao: { tipo: 'sensor', sensor: 'parede_frente' }, corpo: [{ tipo: 'avancar', ref: 'av-1' }] }],
        senao: null,
      },
    ]
    const { refs } = paraContrato(programa)
    const personagem = { posicao: { x: 1, y: 0 }, olhar: 'leste' as const, vida: 1, ataque: 1, alforje: [] }

    const eventos = eventosDoContrato(
      [
        { tipo: 'ramo', caminho: [0], bloco: { tipo: 'se' }, personagem, veredito: 'em_andamento' },
        {
          tipo: 'acao',
          caminho: [0, 'entao', 0],
          bloco: { tipo: 'avancar' },
          personagem,
          veredito: 'vitoria',
          casas: [{ tipo: 'vazio' }, { tipo: 'destino' }],
        },
      ],
      refs,
    )

    assert.deepEqual(
      eventos.map((e) => e.bloco),
      [
        { tipo: 'se', ref: 'se-1' },
        { tipo: 'avancar', ref: 'av-1' },
      ],
    )
    assert.equal(eventos[0].casas, undefined)
    assert.equal(eventos[1].casas?.[1].tipo, 'destino')
  })
})
