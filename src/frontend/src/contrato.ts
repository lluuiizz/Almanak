import type { Casa, Condicao, Evento, Instrucao, Personagem, Veredito } from './tipos'

type Caminho = (number | string)[]
type NoContrato = Record<string, unknown>

export interface ProgramaTraduzido {
  programa: NoContrato[]
  refs: Map<string, string>
}

const SENSOR_DA_API: Record<string, string> = { cheguei_destino: 'destino' }

export function paraContrato(programa: Instrucao[]): ProgramaTraduzido {
  const refs = new Map<string, string>()
  return { programa: traduzirLista(programa, [], refs), refs }
}

function traduzirLista(lista: Instrucao[], caminho: Caminho, refs: Map<string, string>): NoContrato[] {
  return lista.map((instrucao, indice) => traduzirNo(instrucao, [...caminho, indice], refs))
}

function traduzirNo(instrucao: Instrucao, caminho: Caminho, refs: Map<string, string>): NoContrato {
  if (instrucao.ref) refs.set(chaveDoCaminho(caminho), instrucao.ref)

  switch (instrucao.tipo) {
    case 'se': {
      const [entao, ...senaoSe] = instrucao.ramos
      return {
        tipo: 'se',
        pergunta: traduzirCondicao(entao.condicao),
        entao: traduzirLista(entao.corpo, [...caminho, 'entao'], refs),
        ...(senaoSe.length > 0
          ? {
              senaoSe: senaoSe.map((ramo, i) => ({
                pergunta: traduzirCondicao(ramo.condicao),
                entao: traduzirLista(ramo.corpo, [...caminho, 'senaoSe', i, 'entao'], refs),
              })),
            }
          : {}),
        ...(instrucao.senao !== null
          ? { senao: traduzirLista(instrucao.senao, [...caminho, 'senao'], refs) }
          : {}),
      }
    }
    case 'enquanto':
      return {
        tipo: 'enquanto',
        pergunta: traduzirCondicao(instrucao.condicao),
        corpo: traduzirLista(instrucao.corpo, [...caminho, 'corpo'], refs),
      }
    case 'repetir':
      return {
        tipo: 'repetir',
        vezes: instrucao.vezes,
        corpo: traduzirLista(instrucao.corpo, [...caminho, 'corpo'], refs),
      }
    case 'rotina':
      return {
        tipo: 'rotina',
        nome: instrucao.nome,
        corpo: traduzirLista(instrucao.corpo, [...caminho, 'corpo'], refs),
      }
    default:
      return semRef(instrucao)
  }
}

export function traduzirCondicao(condicao: Condicao | null): NoContrato {
  if (condicao === null) {
    throw new Error('A pergunta ainda tem um encaixe vazio.')
  }
  switch (condicao.tipo) {
    case 'sensor':
      return { tipo: 'sensor', nome: SENSOR_DA_API[condicao.sensor] ?? condicao.sensor }
    case 'nao':
      return { tipo: 'nao', operando: traduzirCondicao(condicao.condicao) }
    case 'e':
    case 'ou':
      return {
        tipo: condicao.tipo,
        esquerda: traduzirCondicao(condicao.esquerda),
        direita: traduzirCondicao(condicao.direita),
      }
    case 'alforje_contem':
      return { tipo: 'alforje_contem', item: condicao.item }
    case 'comparacao':
      return {
        tipo: 'comparacao',
        operador: condicao.operador,
        esquerda: { tipo: 'valor', nome: condicao.esquerda },
        direita:
          typeof condicao.direita === 'number'
            ? { tipo: 'numero', valor: condicao.direita }
            : { tipo: 'valor', nome: condicao.direita },
      }
  }
}

interface EventoDaApi {
  tipo?: string
  caminho?: Caminho
  bloco?: { tipo?: string }
  personagem: Personagem
  veredito: Veredito
  casas?: Casa[]
}

export function eventosDoContrato(eventos: unknown[], refs: Map<string, string>): Evento[] {
  return (eventos as EventoDaApi[]).map((evento) => {
    const ref = evento.caminho ? refs.get(chaveDoCaminho(evento.caminho)) : undefined
    return {
      bloco: { tipo: evento.bloco?.tipo ?? evento.tipo ?? 'acao', ...(ref ? { ref } : {}) },
      personagem: evento.personagem,
      veredito: evento.veredito,
      ...(evento.casas ? { casas: evento.casas } : {}),
    }
  })
}

function semRef(instrucao: Instrucao): NoContrato {
  const bloco: NoContrato = { ...instrucao }
  delete bloco.ref
  return bloco
}

function chaveDoCaminho(caminho: Caminho): string {
  return JSON.stringify(caminho)
}
