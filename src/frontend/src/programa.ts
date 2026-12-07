import type { Bloco, Caminho, Condicao, Instrucao, TipoCaixa, Valor } from './tipos'

/* ==========================================================================
 * Árvore editável do Programador de ações.
 *
 * Cada nó tem um `id` estável para a interface. Cada lista de blocos (a raiz,
 * o corpo de um ramo, o `senão`, o corpo de um laço) tem um `listaId`, e cada
 * pergunta (cabeçalho) tem um `perguntaId`. As operações abaixo são puras:
 * recebem a árvore e devolvem uma árvore nova.
 * ========================================================================== */

export const LISTA_RAIZ = 'raiz'

export interface NoAcao {
  id: string
  tipo: 'acao'
  bloco: Bloco
}

export interface RamoEditavel {
  /** Também é o `perguntaId` da pergunta e o `listaId` do corpo do ramo. */
  id: string
  condicao: Condicao | null
  corpo: NoPrograma[]
}

export interface NoSe {
  id: string
  tipo: 'se'
  ramos: RamoEditavel[]
  senao: NoPrograma[] | null
}

export interface NoEnquanto {
  id: string
  tipo: 'enquanto'
  condicao: Condicao | null
  corpo: NoPrograma[]
}

export interface NoRepetir {
  id: string
  tipo: 'repetir'
  vezes: number
  corpo: NoPrograma[]
}

export interface NoChamar {
  id: string
  tipo: 'chamar'
  rotinaId: string
}

export type NoPrograma = NoAcao | NoSe | NoEnquanto | NoRepetir | NoChamar

/** Uma rotina é uma segunda folha do programador, com nome. */
export interface Rotina {
  id: string
  nome: string
  corpo: NoPrograma[]
}

/** O que pode ser arrastado da paleta. */
export type ItemPaleta =
  | { categoria: 'acao'; bloco: Bloco }
  | { categoria: 'caixa'; caixa: TipoCaixa }
  | { categoria: 'condicao'; condicao: Condicao }
  | { categoria: 'chamar'; rotinaId: string }

/** Onde algo pode ser encaixado. */
export type Encaixe = 'corpo' | 'pergunta'

export const VEZES_MIN = 1
export const VEZES_MAX = 20

/* ------------------------------ ids --------------------------------------- */

let contador = 0
export function novoId(prefixo = 'no'): string {
  contador += 1
  return `${prefixo}-${contador}-${Math.random().toString(36).slice(2, 7)}`
}

export function listaSenaoId(seId: string): string {
  return `${seId}:senao`
}

export function listaCorpoId(noId: string): string {
  return `${noId}:corpo`
}

/* --------------------------- regras de encaixe ---------------------------- */

/**
 * Sensores e comparações encaixam só na pergunta.
 * Ações e caixas encaixam só no corpo.
 */
export function podeEncaixar(item: ItemPaleta['categoria'], encaixe: Encaixe): boolean {
  if (item === 'condicao') return encaixe === 'pergunta'
  return encaixe === 'corpo'
}

/* ------------------------------ criação ----------------------------------- */

export function criarNo(item: ItemPaleta): NoPrograma {
  if (item.categoria === 'acao') {
    return { id: novoId('acao'), tipo: 'acao', bloco: { ...item.bloco } }
  }
  if (item.categoria === 'caixa') {
    if (item.caixa === 'rotina') throw new Error('Uma rotina é uma folha, não um bloco.')
    if (item.caixa === 'se' || item.caixa === 'senao') {
      return {
        id: novoId('se'),
        tipo: 'se',
        ramos: [{ id: novoId('ramo'), condicao: null, corpo: [] }],
        senao: item.caixa === 'senao' ? [] : null,
      }
    }
    if (item.caixa === 'enquanto') {
      return { id: novoId('enquanto'), tipo: 'enquanto', condicao: null, corpo: [] }
    }
    return { id: novoId('repetir'), tipo: 'repetir', vezes: 2, corpo: [] }
  }
  if (item.categoria === 'chamar') {
    return { id: novoId('chamar'), tipo: 'chamar', rotinaId: item.rotinaId }
  }
  throw new Error('Sensores e comparações só encaixam na pergunta de uma caixa.')
}

/* ---------------------- percurso genérico das listas ---------------------- */

/** Aplica `f` a cada lista da árvore (inclusive a raiz), de dentro para fora. */
function mapearListas(
  nos: NoPrograma[],
  listaId: string,
  f: (lista: NoPrograma[], listaId: string) => NoPrograma[],
): NoPrograma[] {
  const filhos = nos.map((no) => mapearFilhos(no, f))
  return f(filhos, listaId)
}

function mapearFilhos(
  no: NoPrograma,
  f: (lista: NoPrograma[], listaId: string) => NoPrograma[],
): NoPrograma {
  switch (no.tipo) {
    case 'acao':
    case 'chamar':
      return no
    case 'se':
      return {
        ...no,
        ramos: no.ramos.map((ramo) => ({ ...ramo, corpo: mapearListas(ramo.corpo, ramo.id, f) })),
        senao: no.senao === null ? null : mapearListas(no.senao, listaSenaoId(no.id), f),
      }
    case 'enquanto':
    case 'repetir':
      return { ...no, corpo: mapearListas(no.corpo, listaCorpoId(no.id), f) }
  }
}

function mapearNos(nos: NoPrograma[], f: (no: NoPrograma) => NoPrograma): NoPrograma[] {
  return mapearListas(nos, LISTA_RAIZ, (lista) => lista.map(f))
}

export function encontrarNo(nos: NoPrograma[], id: string): NoPrograma | null {
  for (const no of nos) {
    if (no.id === id) return no
    for (const lista of listasFilhas(no)) {
      const achado = encontrarNo(lista, id)
      if (achado) return achado
    }
  }
  return null
}

function listasFilhas(no: NoPrograma): NoPrograma[][] {
  switch (no.tipo) {
    case 'acao':
    case 'chamar':
      return []
    case 'se':
      return [...no.ramos.map((r) => r.corpo), ...(no.senao ? [no.senao] : [])]
    case 'enquanto':
    case 'repetir':
      return [no.corpo]
  }
}

/** Todos os `listaId` que existem dentro de um nó (inclusive aninhados). */
function listasDentroDe(no: NoPrograma): Set<string> {
  const ids = new Set<string>()
  mapearFilhos(no, (lista, listaId) => {
    ids.add(listaId)
    return lista
  })
  return ids
}

/* ------------------------------ operações --------------------------------- */

export function inserirNo(
  nos: NoPrograma[],
  listaId: string,
  indice: number,
  novo: NoPrograma,
): NoPrograma[] {
  return mapearListas(nos, LISTA_RAIZ, (lista, id) => {
    if (id !== listaId) return lista
    const pos = Math.max(0, Math.min(indice, lista.length))
    return [...lista.slice(0, pos), novo, ...lista.slice(pos)]
  })
}

export function removerNo(nos: NoPrograma[], id: string): NoPrograma[] {
  return mapearListas(nos, LISTA_RAIZ, (lista) => lista.filter((no) => no.id !== id))
}

/**
 * Move um nó existente para outra posição. Recusa mover uma caixa para dentro
 * dela mesma (o que destruiria a árvore).
 */
export function moverNo(
  nos: NoPrograma[],
  id: string,
  listaDestino: string,
  indiceDestino: number,
): NoPrograma[] {
  const no = encontrarNo(nos, id)
  if (!no) return nos
  if (listasDentroDe(no).has(listaDestino)) return nos

  const origem = localizar(nos, id)
  let indice = indiceDestino
  // Ao mover para baixo na mesma lista, a remoção desloca o índice de destino.
  if (origem && origem.listaId === listaDestino && origem.indice < indiceDestino) {
    indice -= 1
  }
  return inserirNo(removerNo(nos, id), listaDestino, indice, no)
}

/** Lista e posição em que um nó está. */
export function localizar(
  nos: NoPrograma[],
  id: string,
): { listaId: string; indice: number; tamanho: number } | null {
  let achado: { listaId: string; indice: number; tamanho: number } | null = null
  mapearListas(nos, LISTA_RAIZ, (lista, listaId) => {
    const indice = lista.findIndex((no) => no.id === id)
    if (indice >= 0) achado = { listaId, indice, tamanho: lista.length }
    return lista
  })
  return achado
}

/** Sobe (-1) ou desce (+1) um nó dentro da sua própria lista. */
export function deslocarNo(nos: NoPrograma[], id: string, delta: -1 | 1): NoPrograma[] {
  const pos = localizar(nos, id)
  if (!pos) return nos
  const alvo = pos.indice + delta
  if (alvo < 0 || alvo >= pos.tamanho) return nos
  return mapearListas(nos, LISTA_RAIZ, (lista, listaId) => {
    if (listaId !== pos.listaId) return lista
    const copia = [...lista]
    const [item] = copia.splice(pos.indice, 1)
    copia.splice(alvo, 0, item)
    return copia
  })
}

function substituirNaExpressao(
  atual: Condicao | null,
  caminho: string[],
  nova: Condicao | null,
): Condicao | null {
  if (caminho.length === 0) return nova
  const [lado, ...resto] = caminho
  if (atual?.tipo === 'nao' && lado === 'operando') {
    return { ...atual, operando: substituirNaExpressao(atual.operando, resto, nova) }
  }
  if ((atual?.tipo === 'e' || atual?.tipo === 'ou') && (lado === 'esquerda' || lado === 'direita')) {
    return { ...atual, [lado]: substituirNaExpressao(atual[lado], resto, nova) }
  }
  return atual
}

/**
 * Encaixa (ou retira, com `null`) um sensor, comparação ou operador numa pergunta.
 * `perguntaId` é o id de um ramo de `se` ou de um `enquanto`, seguido, para os
 * encaixes dentro de operadores, do caminho: `id/esquerda`, `id/direita/operando`…
 */
export function definirCondicao(
  nos: NoPrograma[],
  perguntaId: string,
  condicao: Condicao | null,
): NoPrograma[] {
  const [id, ...caminho] = perguntaId.split('/')
  return mapearNos(nos, (no) => {
    if (no.tipo === 'enquanto' && no.id === id) {
      return { ...no, condicao: substituirNaExpressao(no.condicao, caminho, condicao) }
    }
    if (no.tipo === 'se' && no.ramos.some((r) => r.id === id)) {
      return {
        ...no,
        ramos: no.ramos.map((r) =>
          r.id === id
            ? { ...r, condicao: substituirNaExpressao(r.condicao, caminho, condicao) }
            : r,
        ),
      }
    }
    return no
  })
}

/** Ids dos encaixes ainda vazios de uma expressão, da esquerda para a direita. */
function encaixesVazios(condicao: Condicao | null, id: string): string[] {
  if (condicao === null) return [id]
  if (condicao.tipo === 'nao') return encaixesVazios(condicao.operando, `${id}/operando`)
  if (condicao.tipo === 'e' || condicao.tipo === 'ou') {
    return [
      ...encaixesVazios(condicao.esquerda, `${id}/esquerda`),
      ...encaixesVazios(condicao.direita, `${id}/direita`),
    ]
  }
  return []
}

/** Próximo encaixe vazio na mesma pergunta, para o jogador seguir clicando na paleta. */
export function proximoEncaixeVazio(nos: NoPrograma[], perguntaId: string): string | null {
  const [id] = perguntaId.split('/')
  return listarEncaixesVazios(nos).find((vazio) => vazio.split('/')[0] === id) ?? null
}

function listarEncaixesVazios(nos: NoPrograma[]): string[] {
  const vazios: string[] = []
  mapearNos(nos, (no) => {
    if (no.tipo === 'enquanto') vazios.push(...encaixesVazios(no.condicao, no.id))
    if (no.tipo === 'se') no.ramos.forEach((r) => vazios.push(...encaixesVazios(r.condicao, r.id)))
    return no
  })
  return vazios
}

export function removerChamadas(nos: NoPrograma[], rotinaId: string): NoPrograma[] {
  return mapearListas(nos, LISTA_RAIZ, (lista) =>
    lista.filter((no) => !(no.tipo === 'chamar' && no.rotinaId === rotinaId)),
  )
}

/** Motivo pelo qual as rotinas impedem o Play, ou `null`. */
export function problemaNasRotinas(rotinas: Rotina[]): string | null {
  const nomes = rotinas.map((r) => r.nome.trim())
  if (nomes.some((nome) => nome === '')) return 'Dê um nome a cada rotina para habilitar o Play.'
  if (new Set(nomes).size !== nomes.length) return 'Duas rotinas não podem ter o mesmo nome.'
  return null
}

/** Programa completo enviado no Play: as definições de rotina e a folha principal. */
export function montarPrograma(principal: NoPrograma[], rotinas: Rotina[]): Instrucao[] {
  return [
    ...rotinas.map(
      (r): Instrucao => ({ tipo: 'rotina', nome: r.nome.trim(), corpo: paraArvore(r.corpo, rotinas) }),
    ),
    ...paraArvore(principal, rotinas),
  ]
}

export function adicionarSenaoSe(nos: NoPrograma[], seId: string): NoPrograma[] {
  return mapearNos(nos, (no) =>
    no.tipo === 'se' && no.id === seId
      ? { ...no, ramos: [...no.ramos, { id: novoId('ramo'), condicao: null, corpo: [] }] }
      : no,
  )
}

/** Remove um `senão se` (o ramo `então`, o primeiro, não pode ser removido). */
export function removerRamo(nos: NoPrograma[], seId: string, ramoId: string): NoPrograma[] {
  return mapearNos(nos, (no) => {
    if (no.tipo !== 'se' || no.id !== seId) return no
    if (no.ramos[0]?.id === ramoId) return no
    return { ...no, ramos: no.ramos.filter((r) => r.id !== ramoId) }
  })
}

export function alternarSenao(nos: NoPrograma[], seId: string): NoPrograma[] {
  return mapearNos(nos, (no) =>
    no.tipo === 'se' && no.id === seId ? { ...no, senao: no.senao === null ? [] : null } : no,
  )
}

export function definirVezes(nos: NoPrograma[], id: string, vezes: number): NoPrograma[] {
  const valor = Math.max(VEZES_MIN, Math.min(VEZES_MAX, Math.round(vezes) || VEZES_MIN))
  return mapearNos(nos, (no) => (no.tipo === 'repetir' && no.id === id ? { ...no, vezes: valor } : no))
}

/* ---------------------------- leitura / envio ----------------------------- */

/**
 * Converte a árvore editável na árvore enviada no Play, na forma que o servidor
 * valida (`pergunta`, `entao`, `senaoSe`, `senao`, `corpo`).
 */
export function paraArvore(nos: NoPrograma[], rotinas: Rotina[] = []): Instrucao[] {
  return nos.map((no): Instrucao => {
    switch (no.tipo) {
      case 'acao':
        return { ...no.bloco }
      case 'chamar':
        return { tipo: 'chamar', nome: rotinas.find((r) => r.id === no.rotinaId)?.nome.trim() ?? '' }
      case 'se': {
        const [entao, ...senaoSe] = no.ramos.map((r) => ({
          pergunta: r.condicao,
          entao: paraArvore(r.corpo, rotinas),
        }))
        return {
          tipo: 'se',
          ...entao,
          ...(senaoSe.length > 0 ? { senaoSe } : {}),
          ...(no.senao === null ? {} : { senao: paraArvore(no.senao, rotinas) }),
        }
      }
      case 'enquanto':
        return { tipo: 'enquanto', pergunta: no.condicao, corpo: paraArvore(no.corpo, rotinas) }
      case 'repetir':
        return { tipo: 'repetir', vezes: no.vezes, corpo: paraArvore(no.corpo, rotinas) }
    }
  })
}

/**
 * Bloco da folha que gerou um evento do servidor. O `caminho` aponta para a
 * árvore de `montarPrograma`, em que as rotinas vêm antes da folha principal.
 */
export function localizarCaminho(
  principal: NoPrograma[],
  rotinas: Rotina[],
  caminho: Caminho,
): { folha: string | null; id: string } | null {
  const [primeiro, ...resto] = caminho
  if (typeof primeiro !== 'number') return null
  const rotina = rotinas[primeiro]
  let passos = resto
  let lista: NoPrograma[] | null = principal
  if (rotina) {
    // [índice da rotina, 'corpo', índice do bloco, …]
    lista = rotina.corpo
    passos = resto.slice(1)
  } else {
    passos = [primeiro - rotinas.length, ...resto]
  }

  let no: NoPrograma | undefined
  while (passos.length > 0) {
    const [indice, ...seguintes]: Caminho = passos
    no = lista?.[Number(indice)]
    if (!no || seguintes.length === 0) break
    if (no.tipo === 'se' && seguintes[0] === 'senaoSe') {
      lista = no.ramos[Number(seguintes[1]) + 1]?.corpo ?? null
      passos = seguintes.slice(3)
    } else {
      if (no.tipo === 'se') lista = seguintes[0] === 'senao' ? no.senao : no.ramos[0].corpo
      else lista = 'corpo' in no ? no.corpo : null
      passos = seguintes.slice(1)
    }
    no = undefined
  }
  return no ? { folha: rotina?.id ?? null, id: no.id } : null
}

export function contarBlocos(nos: NoPrograma[]): number {
  return nos.reduce((total, no) => total + 1 + listasFilhas(no).reduce((s, l) => s + contarBlocos(l), 0), 0)
}

/** Perguntas ainda vazias. O Play fica bloqueado enquanto houver alguma. */
export function perguntasVazias(nos: NoPrograma[]): number {
  return listarEncaixesVazios(nos).length
}

/* ------------------------------- rótulos ---------------------------------- */

const ROTULO_SENSOR: Record<string, string> = {
  parede_frente: 'existe parede à frente?',
  inimigo_frente: 'existe inimigo à frente?',
  item_aqui: 'existe item aqui?',
  destino: 'cheguei ao destino?',
  armadilha_frente: 'existe armadilha à frente?',
  passagem_esquerda: 'existe passagem à esquerda?',
}

const ROTULO_VALOR: Record<string, string> = { resistencia_porta: 'resistência da porta' }

export function rotuloItem(item: string): string {
  return item === 'pocao' ? 'poção' : item
}

export function rotuloValor(valor: Valor): string {
  if (valor.tipo === 'numero') return String(valor.valor)
  if (valor.tipo === 'valor') return ROTULO_VALOR[valor.nome] ?? valor.nome
  return `${rotuloValor(valor.esquerda)} + ${rotuloValor(valor.direita)}`
}

export function rotuloCondicao(condicao: Condicao | null): string {
  if (condicao === null) return '…'
  switch (condicao.tipo) {
    case 'sensor':
      return ROTULO_SENSOR[condicao.nome] ?? condicao.nome
    case 'nao':
      return `não ${rotuloCondicao(condicao.operando)}`
    case 'e':
    case 'ou':
      return `${rotuloCondicao(condicao.esquerda)} ${condicao.tipo} ${rotuloCondicao(condicao.direita)}`
    case 'comparacao':
      return `${rotuloValor(condicao.esquerda)} ${condicao.operador} ${rotuloValor(condicao.direita)}`
    case 'alforje_contem':
      return `algum item do alforje é ${rotuloItem(condicao.item)}?`
  }
}

export function rotuloCaixa(caixa: TipoCaixa): string {
  if (caixa === 'se') return 'se … então'
  if (caixa === 'senao') return 'se … então … senão'
  if (caixa === 'rotina') return 'definir rotina'
  if (caixa === 'enquanto') return 'enquanto …'
  return 'repetir N vezes'
}

export function chaveCondicao(condicao: Condicao): string {
  return JSON.stringify(condicao)
}
