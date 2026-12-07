import type { Casa, Direcao, Evento, Personagem, Posicao, Tentativa } from './tipos'

/* ==========================================================================
 * Mapa durante a animação. O servidor decide tudo e devolve o personagem depois
 * de cada ação, mas não as casas: aqui se redesenha o que a ação mudou nelas.
 * ========================================================================== */

type Mapa = Pick<Tentativa, 'largura' | 'altura' | 'casas'>

const PASSO: Record<Direcao, Posicao> = {
  norte: { x: 0, y: -1 },
  leste: { x: 1, y: 0 },
  sul: { x: 0, y: 1 },
  oeste: { x: -1, y: 0 },
}

// Os mesmos valores do motor (`itens.ts` e `talentos.ts` do servidor).
const DANO_DOS_ITENS: Record<string, number> = { espada: 2, pedra: 1, tocha: 1 }

function forcaDoAtaque(personagem: Personagem, talento: string | null): number {
  const item = personagem.mao ? (DANO_DOS_ITENS[personagem.mao] ?? 0) : 0
  return personagem.ataque + item + (talento === 'pulso_firme' ? 1 : 0)
}

function indiceDa(mapa: Mapa, { x, y }: Posicao): number | null {
  return x < 0 || y < 0 || x >= mapa.largura || y >= mapa.altura ? null : y * mapa.largura + x
}

/** Casas depois do evento. Devolve a mesma lista quando nada mudou. */
export function casasDepoisDoEvento(
  mapa: Mapa,
  antes: Personagem,
  evento: Evento,
  talento: string | null,
): Casa[] {
  // Vida zerada ou limite: só a ação que chegou a acontecer muda o mapa.
  const { bloco, personagem: depois, veredito } = evento
  if (veredito === 'limite_de_passos') return mapa.casas

  const trocar = (indice: number, casa: Casa) =>
    mapa.casas.map((atual, i) => (i === indice ? casa : atual))
  const passo = PASSO[depois.olhar]
  const aqui = indiceDa(mapa, depois.posicao)
  const frente = indiceDa(mapa, { x: depois.posicao.x + passo.x, y: depois.posicao.y + passo.y })

  if (bloco.tipo === 'pegar' && aqui !== null) {
    const casa = mapa.casas[aqui]
    const semAlforje = depois.capacidadeDoAlforje === undefined
    const guardou = semAlforje || depois.alforje.length > antes.alforje.length
    if (casa.tipo === 'item' && casa.conteudo && guardou) return trocar(aqui, { tipo: 'vazio' })
  }

  if (frente === null) return mapa.casas
  const casa = mapa.casas[frente]
  const abrir = (): Casa => ({ tipo: casa.liberaDestino ? 'destino' : 'vazio' })

  if (bloco.tipo === 'usar' && casa.tipo === 'porta') {
    if (depois.alforje.length < antes.alforje.length) return trocar(frente, abrir())
  }
  if (bloco.tipo === 'atacar') {
    const forca = forcaDoAtaque(antes, talento)
    const resistencia = casa.resistencia ?? 1
    if (casa.tipo === 'porta' && forca >= resistencia) return trocar(frente, abrir())
    if (casa.tipo === 'inimigo') {
      return trocar(
        frente,
        forca >= resistencia ? { tipo: 'vazio' } : { ...casa, resistencia: resistencia - forca },
      )
    }
  }
  return mapa.casas
}

/** A armadilha só aparece no mapa de quem tem Olhar atento. */
export function casasVisiveis(casas: Casa[], talento: string | null): Casa[] {
  if (talento === 'olhar_atento') return casas
  return casas.map((casa) => (casa.tipo === 'armadilha' ? { tipo: 'vazio' } : casa))
}
