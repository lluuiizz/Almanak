import { rotuloBloco } from './dadosFase1'
import { rotuloCondicao, type NoPrograma } from './programa'
import type { Casa, Personagem } from './tipos'

const NOME_DO_ITEM: Readonly<Record<string, string>> = { pocao: 'poção' }

export function nomeDoItem(item: string | undefined): string {
  return item ? (NOME_DO_ITEM[item] ?? item) : ''
}

function mudancaNoPersonagem(antes: Personagem, depois: Personagem): string | null {
  if (depois.vida < antes.vida) return `Ai! Perdeu ${antes.vida - depois.vida} de vida.`
  if (depois.ataque > antes.ataque) return `Pegou! Ataque agora é ${depois.ataque}.`
  if (depois.alforje.length > antes.alforje.length) {
    return `Guardou ${nomeDoItem(depois.alforje[depois.alforje.length - 1])} no alforje.`
  }
  if (depois.alforje.length < antes.alforje.length) {
    const usado = antes.alforje.find((item, i) => depois.alforje[i] !== item)
    return `Usou ${nomeDoItem(usado)}.`
  }
  return null
}

function contar(casas: Casa[], quais: (casa: Casa) => boolean): number {
  return casas.filter(quais).length
}

function mudancaNoMapa(antes: Casa[], depois: Casa[]): string | null {
  const inimigo = (casa: Casa) => casa.tipo === 'inimigo'
  const portaFechada = (casa: Casa) => casa.tipo === 'porta' && casa.aberto !== true
  if (contar(depois, inimigo) < contar(antes, inimigo)) return 'Inimigo derrotado!'
  if (contar(depois, portaFechada) < contar(antes, portaFechada)) return 'A porta abriu!'
  return null
}

function rotuloDoNo(no: NoPrograma): string {
  switch (no.tipo) {
    case 'acao':
      return rotuloBloco(no.bloco)
    case 'se':
      return `Pergunta: ${rotuloCondicao(no.ramos[0].condicao)}`
    case 'enquanto':
      return `Enquanto ${rotuloCondicao(no.condicao)}`
    case 'repetir':
      return `Repetir ${no.vezes} vezes`
    case 'rotina':
      return `Rotina ${no.nome}`
  }
}

export function fraseDoPasso(
  no: NoPrograma | null,
  antes: Personagem,
  depois: Personagem,
  casasAntes: Casa[] = [],
  casasDepois: Casa[] = casasAntes,
): string {
  if (!no) return ''
  return mudancaNoMapa(casasAntes, casasDepois) ?? mudancaNoPersonagem(antes, depois) ?? rotuloDoNo(no)
}
