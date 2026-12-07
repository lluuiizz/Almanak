import {
  Armadilha,
  Bandeira,
  Espinhos,
  Heroi,
  Inimigo,
  Item,
  MarcoX,
  Nuvem,
  Porta,
  Portao,
  SetaOlhar,
} from './Sprites'
import type { Bloco, Casa, Direcao, Fase, Personagem, Posicao, Tentativa } from './tipos'
import { nomeDoItem } from './narracao'

export interface RepresentacaoCasa {
  chaveVisual:
    | 'jogador'
    | 'marco'
    | 'destino'
    | 'parede'
    | 'portao'
    | 'inimigo'
    | 'bau'
    | 'porta'
    | 'espinhos'
    | 'armadilha'
    | 'vazio'
  classeCss: string
  icone: string
  rotulo: string
  legenda: string
  detalhe?: string
}

/**
 * Determina se o olhar do personagem deve ser exibido na fase atual.
 * Critério de aceite: "O olhar do personagem aparece a partir da fase em que virar existe."
 * No README, o olhar nasce na fase 3 (O muro) / quando os blocos `virar` existem na paleta
 * ou a partir da fase em que virar é introduzido.
 */
export function faseMostraOlhar(
  faseOuBlocos: Pick<Fase, 'ordem' | 'blocosLiberados' | 'exibirOlhar'> | Bloco[],
): boolean {
  if (Array.isArray(faseOuBlocos)) {
    return faseOuBlocos.some((bloco) => bloco.tipo === 'virar')
  }
  if (typeof faseOuBlocos.exibirOlhar === 'boolean') {
    return faseOuBlocos.exibirOlhar
  }
  if (faseOuBlocos.blocosLiberados.some((bloco) => bloco.tipo === 'virar')) {
    return true
  }
  // A partir da fase 3 ("O muro") o personagem passa a ter um olhar e blocos de giro/avançar entram na progressão
  return faseOuBlocos.ordem >= 3
}

/**
 * Determina se uma fase ou tentativa tem neblina ativa (Fase 5 — O corredor cego).
 */
export function tentativaTemNeblina(
  faseIdOuOrdem: string | number,
  temNeblinaExplicita?: boolean,
): boolean {
  if (typeof temNeblinaExplicita === 'boolean') {
    return temNeblinaExplicita
  }
  if (typeof faseIdOuOrdem === 'number') {
    return faseIdOuOrdem === 5
  }
  return faseIdOuOrdem === 'fase-5'
}

/**
 * Verifica se duas posições são a mesma casa ou vizinhas no mapa.
 * Critério de aceite: "Na fase 5 só a casa atual e as vizinhas ficam visíveis.
 * O resto permanece encoberto enquanto o personagem não se aproxima."
 */
export function ehCasaAtualOuVizinha(origem: Posicao, alvo: Posicao): boolean {
  const dx = Math.abs(origem.x - alvo.x)
  const dy = Math.abs(origem.y - alvo.y)
  return dx + dy <= 1
}

/**
 * Calcula o conjunto de chaves `"x,y"` visíveis para o personagem.
 * Quando `neblinaAtiva` é verdadeiro (Fase 5), apenas a casa atual e suas vizinhas
 * diretas (ou visitadas ao se aproximar) ficam visíveis.
 */
export function casaVisivelNaNeblina(
  posicaoJogador: Posicao,
  posicaoCasa: Posicao,
  neblinaAtiva: boolean,
  casasReveladas?: ReadonlySet<string>,
): boolean {
  if (!neblinaAtiva) return true
  if (ehCasaAtualOuVizinha(posicaoJogador, posicaoCasa)) return true
  if (casasReveladas && casasReveladas.has(`${posicaoCasa.x},${posicaoCasa.y}`)) return true
  return false
}

/**
 * Devolve uma representação visual distinta para cada elemento do mapa citado na issue:
 * - casa do jogador
 * - marco X
 * - destino
 * - paredes
 * - portão
 * - inimigo
 * - baú (item / bau)
 * - porta
 * - espinhos
 * - armadilha
 */
export function obterRepresentacaoCasa(
  casa: Casa,
  opcoes: { temJogador: boolean; ehInicio: boolean },
): RepresentacaoCasa {
  if (opcoes.temJogador) {
    return {
      chaveVisual: 'jogador',
      classeCss: 'cell-active cell-type-jogador',
      icone: 'P',
      rotulo: 'Player',
      legenda: 'Casa do Jogador',
    }
  }

  if (casa.marco) {
    return {
      chaveVisual: 'marco',
      classeCss: 'cell-checkpoint cell-type-marco',
      icone: 'X',
      rotulo: 'X',
      legenda: 'Marco (X)',
    }
  }

  switch (casa.tipo) {
    case 'destino':
      return {
        chaveVisual: 'destino',
        classeCss: 'cell-goal cell-type-destino',
        icone: '⚑',
        rotulo: 'Destino',
        legenda: 'Objetivo',
      }

    case 'parede':
      return {
        chaveVisual: 'parede',
        classeCss: 'cell-wall cell-type-parede',
        icone: '█',
        rotulo: 'Parede',
        legenda: 'Parede / Muro',
      }

    case 'portao': {
      const aberto = casa.aberto === true
      return {
        chaveVisual: 'portao',
        classeCss: `cell-gate cell-type-portao ${aberto ? 'gate-open' : 'gate-closed'}`,
        icone: aberto ? '∏' : '╬',
        rotulo: aberto ? 'Portão aberto' : 'Portão fechado',
        legenda: 'Portão',
        detalhe: aberto ? 'Passagem livre' : 'Bloqueado',
      }
    }

    case 'inimigo':
      return {
        chaveVisual: 'inimigo',
        classeCss: 'cell-enemy cell-type-inimigo',
        icone: '☠',
        rotulo: 'Inimigo',
        legenda: casa.resistencia ? `Guardião (Res. ${casa.resistencia})` : 'Guarda / Inimigo',
      }

    case 'bau':
    case 'item':
      return {
        chaveVisual: 'bau',
        classeCss: 'cell-chest cell-type-bau',
        icone: '❖',
        rotulo: casa.conteudo ? `Baú (${nomeDoItem(casa.conteudo)})` : 'Baú',
        legenda: 'Baú / Item',
        detalhe: casa.conteudo,
      }

    case 'porta':
      return {
        chaveVisual: 'porta',
        classeCss: 'cell-door cell-type-porta',
        icone: '⛩',
        rotulo: 'Porta',
        legenda: casa.resistencia ? `Porta lacrada (Res. ${casa.resistencia})` : 'Porta lacrada',
      }

    case 'espinhos':
      return {
        chaveVisual: 'espinhos',
        classeCss: 'cell-spikes cell-type-espinhos',
        icone: '▲▲',
        rotulo: 'Espinhos',
        legenda: casa.dano ? `Espinhos (-${casa.dano} vida)` : 'Espinhos',
      }

    case 'armadilha':
      return {
        chaveVisual: 'armadilha',
        classeCss: 'cell-trap cell-type-armadilha',
        icone: '⊗',
        rotulo: 'Armadilha',
        legenda: casa.dano ? `Armadilha (-${casa.dano} vida)` : 'Armadilha',
      }

    case 'vazio':
    default:
      return {
        chaveVisual: 'vazio',
        classeCss: 'cell-empty cell-type-vazio',
        icone: opcoes.ehInicio ? '◎' : '·',
        rotulo: opcoes.ehInicio ? 'Início' : '',
        legenda: opcoes.ehInicio ? 'Posição Inicial' : 'Caminho',
      }
  }
}

interface TabuleiroMapaProps {
  tentativa: Tentativa
  personagem: Personagem
  executando: boolean
  mostrarOlhar: boolean
  neblinaAtiva: boolean
  casasReveladas?: ReadonlySet<string>
}

const GIRO_DO_OLHAR: Record<Direcao, number> = { leste: 0, sul: 90, oeste: 180, norte: 270 }

function tamanhoDaCasa(largura: number): number {
  if (largura > 8) return 64
  if (largura > 6) return 80
  if (largura > 3) return 96
  return 120
}

function fundoDaCasa(casa: Casa, x: number, y: number): string {
  if (casa.tipo === 'parede') return 'chao-parede'
  if (casa.tipo === 'destino') return 'chao-destino'
  if (casa.tipo === 'espinhos') return 'chao-espinhos'
  return (x + y) % 2 === 0 ? 'chao-grama' : 'chao-grama-escura'
}

function seloDaCasa(casa: Casa): string | null {
  if ((casa.tipo === 'inimigo' || casa.tipo === 'porta') && casa.resistencia && !casa.aberto) {
    return `força ${casa.resistencia}`
  }
  if ((casa.tipo === 'espinhos' || casa.tipo === 'armadilha') && casa.dano) {
    return `-${casa.dano} vida`
  }
  return null
}

function DesenhoDaCasa({ casa, rotulo }: { casa: Casa; rotulo: string }) {
  if (casa.marco) return <MarcoX className="sprite sprite-chao" rotulo={rotulo} />
  switch (casa.tipo) {
    case 'destino':
      return <Bandeira className="sprite boia" rotulo={rotulo} />
    case 'inimigo':
      return <Inimigo className="sprite boia" rotulo={rotulo} />
    case 'porta':
      return <Porta className="sprite" rotulo={rotulo} aberta={casa.aberto === true} />
    case 'portao':
      return <Portao className="sprite" rotulo={rotulo} aberto={casa.aberto === true} />
    case 'item':
    case 'bau':
      return <Item className="sprite sprite-item boia" rotulo={rotulo} conteudo={casa.conteudo} />
    case 'espinhos':
      return <Espinhos className="sprite" rotulo={rotulo} />
    case 'armadilha':
      return <Armadilha className="sprite" rotulo={rotulo} />
    default:
      return null
  }
}

export function TabuleiroMapa({
  tentativa,
  personagem,
  executando,
  mostrarOlhar,
  neblinaAtiva,
  casasReveladas,
}: TabuleiroMapaProps) {
  const tamanho = tamanhoDaCasa(tentativa.largura)
  return (
    <div
      className="tabuleiro-moldura"
      role="region"
      aria-label={`Mapa da fase ${tentativa.faseId}`}
      data-fase-id={tentativa.faseId}
      data-semente={tentativa.semente}
      data-neblina={neblinaAtiva ? 'ativa' : 'inativa'}
    >
      <div
        className="tabuleiro"
        data-largura={tentativa.largura}
        data-altura={tentativa.altura}
        style={{
          gridTemplateColumns: `repeat(${tentativa.largura}, ${tamanho}px)`,
          gridTemplateRows: `repeat(${tentativa.altura}, ${tamanho}px)`,
        }}
      >
        {tentativa.casas.map((casa, idx) => {
          const x = idx % tentativa.largura
          const y = Math.floor(idx / tentativa.largura)
          const visivel = casaVisivelNaNeblina(personagem.posicao, { x, y }, neblinaAtiva, casasReveladas)

          if (!visivel) {
            const escondeDestino = casa.tipo === 'destino'
            return (
              <div
                key={`${x}-${y}`}
                className={`casa casa-neblina ${escondeDestino ? 'casa-farol' : ''}`}
                data-coord={`${x},${y}`}
                data-tipo-visual={escondeDestino ? 'farol' : 'neblina'}
                aria-label={escondeDestino ? 'Chegada escondida na neblina' : 'Neblina'}
              >
                {escondeDestino ? (
                  <Bandeira className="sprite sprite-farol" />
                ) : (
                  <Nuvem className="sprite sprite-nuvem" />
                )}
              </div>
            )
          }

          const rep = obterRepresentacaoCasa(casa, { temJogador: false, ehInicio: false })
          const selo = seloDaCasa(casa)
          return (
            <div
              key={`${x}-${y}`}
              className={`casa ${fundoDaCasa(casa, x, y)} ${rep.classeCss}`}
              data-coord={`${x},${y}`}
              data-tipo-visual={rep.chaveVisual}
              aria-label={rep.legenda}
            >
              <DesenhoDaCasa casa={casa} rotulo={rep.rotulo || rep.legenda} />
              {selo && <span className="casa-selo">{selo}</span>}
            </div>
          )
        })}

        <div
          className={`heroi ${executando ? 'andando' : ''}`}
          style={{
            width: tamanho,
            height: tamanho,
            transform: `translate(${personagem.posicao.x * tamanho}px, ${personagem.posicao.y * tamanho}px)`,
          }}
          data-olhar={mostrarOlhar ? personagem.olhar : 'oculto'}
        >
          {mostrarOlhar && (
            <div className="heroi-olhar" style={{ transform: `rotate(${GIRO_DO_OLHAR[personagem.olhar]}deg)` }}>
              <SetaOlhar className="heroi-seta" />
            </div>
          )}
          <Heroi className="heroi-corpo" rotulo={mostrarOlhar ? `Você, olhando para ${personagem.olhar}` : 'Você'} />
        </div>
      </div>
    </div>
  )
}
