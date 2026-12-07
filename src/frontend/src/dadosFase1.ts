import { rotuloItem } from './programa'
import type { Bloco, Fase, Resultado, Veredito } from './tipos'

/* ==========================================================================
 * Textos da interface. Mapas, blocos liberados e execução vêm do servidor.
 * ========================================================================== */

const FASES_COM_SORTEIO = new Set(['fase-4', 'fase-5', 'fase-6', 'fase-10', 'fase-12'])

export function faseTemSorteio(faseId: string): boolean {
  return FASES_COM_SORTEIO.has(faseId)
}

export function rotuloBloco(bloco: Bloco): string {
  if (bloco.tipo === 'mover') {
    const mapa = {
      esquerda: 'Mover-se à esquerda',
      direita: 'Mover-se à direita',
      cima: 'Mover-se para cima',
      baixo: 'Mover-se para baixo',
    }
    return mapa[bloco.direcao]
  }
  if (bloco.tipo === 'virar') {
    return bloco.sentido === 'esquerda' ? 'Virar à esquerda' : 'Virar à direita'
  }
  if (bloco.tipo === 'avancar') return 'Avançar'
  if (bloco.tipo === 'atacar') return 'Atacar'
  if (bloco.tipo === 'usar') return `Usar ${rotuloItem(bloco.item)} na porta`
  if (bloco.tipo === 'recuar') return 'Recuar'
  return 'Pegar'
}

export function iconeBloco(bloco: Bloco): string {
  if (bloco.tipo === 'mover') {
    const setas = {
      esquerda: '←',
      direita: '→',
      cima: '↑',
      baixo: '↓',
    }
    return setas[bloco.direcao]
  }
  if (bloco.tipo === 'virar') return bloco.sentido === 'esquerda' ? '↶' : '↷'
  if (bloco.tipo === 'avancar') return '▲'
  if (bloco.tipo === 'atacar') return '⚔'
  if (bloco.tipo === 'usar') return '⚿'
  if (bloco.tipo === 'recuar') return '▽'
  return '✦'
}

export function mensagemVeredito(
  veredito: Veredito,
  parouNoMarcoX: boolean,
  fase?: Pick<Fase, 'conceito'>,
  aviso?: Resultado['aviso'],
): {
  titulo: string
  detalhe: string
  tom: 'sucesso' | 'erro' | 'aviso'
} {
  switch (veredito) {
    case 'vitoria':
      return {
        titulo: '🎉 Parabéns, você venceu a fase!',
        detalhe: fase ? `Você praticou: ${fase.conceito}.` : 'Você chegou ao destino.',
        tom: 'sucesso',
      }
    case 'parede':
      return {
        titulo: 'Ops, você bateu na parede!',
        detalhe: 'Seu programa continua aqui. Mude algum bloco e tente de novo.',
        tom: 'erro',
      }
    case 'inimigo':
      return {
        titulo: 'Ops, você esbarrou no inimigo!',
        detalhe: 'Ataque ou desvie antes de avançar.',
        tom: 'erro',
      }
    case 'vida_zerada':
      return {
        titulo: 'Sua vida acabou!',
        detalhe: 'Procure um caminho com menos perigo e tente de novo.',
        tom: 'erro',
      }
    case 'limite_de_passos':
      return aviso === 'repeticao_sem_fim'
        ? {
            titulo: 'A repetição não encontrou fim!',
            detalhe: 'Veja a pergunta do laço: o que faz ele parar?',
            tom: 'erro',
          }
        : {
            titulo: 'Os passos acabaram!',
            detalhe: 'Tente chegar ao destino com menos passos.',
            tom: 'erro',
          }
    case 'sem_vitoria':
    default:
      return parouNoMarcoX
        ? {
            titulo: 'Quase lá! Você parou no X.',
            detalhe: 'Adicione mais um bloco "Mover-se à direita".',
            tom: 'aviso',
          }
        : {
            titulo: 'Ainda não chegou ao destino.',
            detalhe: 'Adicione ou mude blocos e tente de novo.',
            tom: 'aviso',
          }
  }
}
