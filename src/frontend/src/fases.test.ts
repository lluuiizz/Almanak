import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { validarPrograma } from '../../backend/src/arvore'
import { faseDoCatalogo } from '../../backend/src/catalogo'
import { abrirTentativa } from '../../backend/src/fase1'
import { executar } from '../../backend/src/motor'
import { normalizarFase, normalizarTentativa } from './apiFases'
import { localizarCaminho, montarPrograma, novoId, type NoPrograma, type Rotina } from './programa'
import { casasDepoisDoEvento } from './reproducao'
import type { Bloco, Condicao, Evento, Sensor, Valor } from './tipos'

/*
 * As soluções do README, montadas como o jogador as monta no programador e
 * executadas no motor do servidor.
 */

const acao = (bloco: Bloco): NoPrograma => ({ id: novoId(), tipo: 'acao', bloco })
const mover = (direcao: 'direita' | 'baixo' | 'cima') => acao({ tipo: 'mover', direcao })
const virar = (sentido: 'esquerda' | 'direita') => acao({ tipo: 'virar', sentido })
const faz = (tipo: 'avancar' | 'atacar' | 'pegar' | 'recuar') => acao({ tipo })
const sensor = (nome: Sensor): Condicao => ({ tipo: 'sensor', nome })
const nao = (operando: Condicao): Condicao => ({ tipo: 'nao', operando })
const valor = (nome: string): Valor => ({ tipo: 'valor', nome })
const se = (ramos: [Condicao, NoPrograma[]][], senao: NoPrograma[] | null = null): NoPrograma => ({
  id: novoId(),
  tipo: 'se',
  ramos: ramos.map(([condicao, corpo]) => ({ id: novoId(), condicao, corpo })),
  senao,
})
const enquanto = (condicao: Condicao, ...corpo: NoPrograma[]): NoPrograma => ({
  id: novoId(),
  tipo: 'enquanto',
  condicao,
  corpo,
})
const repetir = (vezes: number, ...corpo: NoPrograma[]): NoPrograma => ({
  id: novoId(),
  tipo: 'repetir',
  vezes,
  corpo,
})
const ateODestino = (...corpo: NoPrograma[]) => enquanto(nao(sensor('destino')), ...corpo)

function jogar(
  faseId: string,
  principal: NoPrograma[],
  { semente = 1, talento = null, rotinas = [] }: { semente?: number; talento?: string | null; rotinas?: Rotina[] } = {},
) {
  const fase = faseDoCatalogo(faseId, semente)
  assert.ok(fase)
  // Ida e volta em JSON: o que trafega no Play.
  const enviado = JSON.parse(JSON.stringify(montarPrograma(principal, rotinas)))
  const resultado = executar(abrirTentativa(fase, validarPrograma(enviado), semente, talento))

  // Todo evento aponta para um bloco da folha, e o mapa animado deixa passar por onde o motor passou.
  const tentativa = normalizarTentativa({ faseId, estadoInicial: { ...fase, personagem: fase.inicio } })
  let { casas } = tentativa
  let antes = tentativa.inicio
  for (const bruto of resultado.eventos) {
    const evento = bruto as Evento
    assert.ok(localizarCaminho(principal, rotinas, evento.caminho ?? []), JSON.stringify(evento.caminho))
    casas = casasDepoisDoEvento({ ...tentativa, casas }, antes, evento, talento)
    antes = evento.personagem
    const { x, y } = evento.personagem.posicao
    assert.ok(!['parede', 'inimigo', 'porta'].includes(casas[y * tentativa.largura + x].tipo), faseId)
  }
  return resultado
}

const SEMENTES = Array.from({ length: 20 }, (_, i) => i + 1)
const desvio = () => [mover('baixo'), mover('direita'), mover('direita'), mover('direita')]

function vence(nome: string, faseId: string, principal: NoPrograma[], opcoes: Parameters<typeof jogar>[2] = {}) {
  it(nome, () => {
    for (const semente of SEMENTES) {
      assert.equal(jogar(faseId, principal, { ...opcoes, semente }).veredito, 'vitoria', `semente ${semente}`)
    }
  })
}

describe('Soluções do README no motor do servidor', () => {
  vence('fase 2, a curva (#31)', 'fase-2', [
    ...Array.from({ length: 4 }, () => mover('direita')),
    mover('baixo'),
    mover('baixo'),
  ])
  vence('fase 3, o muro (#32)', 'fase-3', [
    mover('direita'),
    mover('direita'),
    se([[sensor('parede_frente'), desvio()]]),
  ])
  vence('fase 4, o portão (#33)', 'fase-4', [
    mover('direita'),
    mover('direita'),
    se([[sensor('parede_frente'), desvio()]], [mover('direita'), mover('direita')]),
  ])
  vence('fase 5, o corredor cego (#34)', 'fase-5', [
    enquanto(nao(sensor('parede_frente')), faz('avancar')),
    virar('direita'),
    faz('avancar'),
  ])
  vence('fase 6, a patrulha (#35)', 'fase-6', [
    ateODestino(
      se(
        [
          [sensor('inimigo_frente'), [faz('atacar')]],
          [sensor('parede_frente'), [virar('esquerda')]],
        ],
        [faz('avancar')],
      ),
    ),
  ])
  vence('fase 7, a escada (#36)', 'fase-7', [
    repetir(3, mover('direita'), mover('direita'), mover('cima')),
  ])

  const contornar: Rotina = {
    id: 'r1',
    nome: ' contornar ',
    corpo: [
      virar('esquerda'),
      faz('avancar'),
      virar('direita'),
      faz('avancar'),
      faz('avancar'),
      virar('direita'),
      faz('avancar'),
      virar('esquerda'),
    ],
  }
  vence(
    'fase 8, três alcovas (#37, #25)',
    'fase-8',
    [repetir(3, { id: 'chamada', tipo: 'chamar', rotinaId: 'r1' })],
    { rotinas: [contornar] },
  )

  vence('fase 9, a porta lacrada (#38)', 'fase-9', [
    mover('direita'),
    mover('direita'),
    mover('direita'),
    se(
      [
        [
          { tipo: 'comparacao', operador: '>=', esquerda: valor('ataque'), direita: valor('resistencia_porta') },
          [faz('atacar')],
        ],
      ],
      [mover('cima'), faz('pegar')],
    ),
    mover('direita'),
    faz('atacar'),
    faz('avancar'),
  ])
  vence('fase 10, o alforje (#39)', 'fase-10', [
    ateODestino(
      se(
        [[{ tipo: 'alforje_contem', item: 'chave' }, [acao({ tipo: 'usar', item: 'chave' }), faz('avancar')]]],
        [faz('avancar'), faz('pegar')],
      ),
    ),
  ])
  vence(
    'fase 11 com Olhar atento (#40)',
    'fase-11',
    [
      ateODestino(
        se(
          [[sensor('armadilha_frente'), [virar('esquerda'), faz('avancar'), virar('direita')]]],
          [faz('avancar')],
        ),
      ),
    ],
    { talento: 'olhar_atento' },
  )
  vence(
    'fase 11 com Pulso firme (#40)',
    'fase-11',
    [
      mover('baixo'),
      virar('esquerda'),
      ateODestino(se([[sensor('inimigo_frente'), [faz('atacar')]]], [faz('avancar')])),
    ],
    { talento: 'pulso_firme' },
  )
  vence('fase 12, a encruzilhada (#41)', 'fase-12', [
    ateODestino(
      se(
        [
          [
            { tipo: 'e', esquerda: sensor('parede_frente'), direita: sensor('passagem_esquerda') },
            [virar('esquerda'), faz('avancar')],
          ],
          [
            {
              tipo: 'ou',
              esquerda: sensor('inimigo_frente'),
              direita: { tipo: 'comparacao', operador: '<=', esquerda: valor('vida'), direita: { tipo: 'numero', valor: 2 } },
            },
            [faz('recuar')],
          ],
        ],
        [faz('avancar')],
      ),
    ),
  ])
})

describe('Detalhes que a tela lê do servidor', () => {
  it('a fase 10 abre com quatro espaços e a chave no alforje acompanha os eventos', () => {
    const fase = normalizarFase(faseDoCatalogo('fase-10', 1))
    assert.equal(fase.inicio.capacidadeDoAlforje, 4)
    const eventos = jogar('fase-10', [faz('avancar'), faz('pegar')]).eventos
    assert.equal(eventos.at(-1)?.personagem.alforje.length, 1)
  })

  it('a fase 11 oferece ataque + DANO_TALENTO só para leitura', () => {
    const fase = normalizarFase(faseDoCatalogo('fase-11', 1))
    assert.deepEqual(fase.valoresLiberados?.at(-1), {
      tipo: 'soma',
      esquerda: valor('ataque'),
      direita: valor('DANO_TALENTO'),
    })
  })

  it('o laço sem fim chega com o aviso próprio', () => {
    const resultado = jogar('fase-5', [enquanto(nao(sensor('destino')), virar('direita'))])
    assert.equal(resultado.veredito, 'limite_de_passos')
    assert.equal(resultado.aviso, 'repeticao_sem_fim')
  })

  it('localizarCaminho distingue então, senão se e senão', () => {
    const [a, b, c] = [faz('avancar'), faz('atacar'), faz('pegar')]
    const no = se([[sensor('parede_frente'), [a]], [sensor('item_aqui'), [b]]], [c])
    const id = (...caminho: (string | number)[]) => localizarCaminho([no], [], caminho)?.id
    assert.equal(id(0), no.id)
    assert.equal(id(0, 'entao', 0), a.id)
    assert.equal(id(0, 'senaoSe', 0, 'entao', 0), b.id)
    assert.equal(id(0, 'senao', 0), c.id)
    assert.equal(id(0, 'senao', 9), undefined)
  })
})
