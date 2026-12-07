export type Direcao = 'norte' | 'leste' | 'sul' | 'oeste'
export type DirecaoMovimento = 'esquerda' | 'direita' | 'cima' | 'baixo'

export type TipoCasa =
  | 'vazio'
  | 'parede'
  | 'portao'
  | 'destino'
  | 'inimigo'
  | 'item'
  | 'bau'
  | 'porta'
  | 'espinhos'
  | 'armadilha'

export interface Casa {
  tipo: TipoCasa
  marco?: boolean
  aberto?: boolean
  resistencia?: number
  dano?: number
  conteudo?: string
  liberaDestino?: boolean
}

export interface Tentativa {
  id?: string
  semente: number
  faseId: string
  largura: number
  altura: number
  casas: Casa[]
  inicio: Personagem
  limiteDePassos: number
  programa: Instrucao[]
  temNeblina?: boolean
}

export interface Posicao {
  x: number
  y: number
}

export interface Personagem {
  posicao: Posicao
  olhar: Direcao
  vida: number
  ataque: number
  alforje: string[]
  capacidadeDoAlforje?: number
}

export type Bloco =
  | { tipo: 'mover'; direcao: DirecaoMovimento }
  | { tipo: 'virar'; sentido: 'esquerda' | 'direita' }
  | { tipo: 'avancar' }
  | { tipo: 'recuar' }
  | { tipo: 'atacar' }
  | { tipo: 'pegar' }
  | { tipo: 'usar'; item: string }
  | { tipo: 'chamar'; nome: string }

export interface BlocoInstancia {
  id: string
  bloco: Bloco
}

/* --------------------------------------------------------------------------
 * Árvore de blocos (programador com aninhamento)
 * Sensores e comparações ocupam só a pergunta de uma caixa.
 * Ações (e futuramente chamadas de rotina) ocupam só o corpo.
 * -------------------------------------------------------------------------- */

export type Sensor =
  | 'parede_frente'
  | 'inimigo_frente'
  | 'item_aqui'
  | 'cheguei_destino'
  | 'armadilha_frente'
  | 'passagem_esquerda'

export type VariavelPersonagem = 'vida' | 'ataque' | 'resistencia_porta'
export type OperadorComparacao = '>=' | '<=' | '>' | '<' | '=='

export type Condicao =
  | { tipo: 'sensor'; sensor: Sensor }
  | { tipo: 'nao'; condicao: Condicao | null }
  | { tipo: 'e' | 'ou'; esquerda: Condicao | null; direita: Condicao | null }
  | {
      tipo: 'comparacao'
      esquerda: VariavelPersonagem
      operador: OperadorComparacao
      direita: number | VariavelPersonagem
    }
  | { tipo: 'alforje_contem'; item: string }

/** Ação executável. `ref` é opcional e só serve para o cliente destacar o bloco em execução. */
export type Acao = Bloco & { ref?: string }

export interface RamoSe {
  /** `null` enquanto o jogador não encaixou uma pergunta. */
  condicao: Condicao | null
  corpo: Instrucao[]
}

export type Instrucao =
  | Acao
  | {
      tipo: 'se'
      /** ramos[0] é o `então`; os seguintes são `senão se`. */
      ramos: RamoSe[]
      /** `null` quando a caixa não tem `senão`. */
      senao: Instrucao[] | null
      ref?: string
    }
  | { tipo: 'enquanto'; condicao: Condicao | null; corpo: Instrucao[]; ref?: string }
  | { tipo: 'repetir'; vezes: number; corpo: Instrucao[]; ref?: string }
  | { tipo: 'rotina'; nome: string; corpo: Instrucao[]; ref?: string }

export type TipoCaixa = 'se' | 'enquanto' | 'repetir' | 'rotina'

export type Veredito =
  | 'sem_vitoria'
  | 'vitoria'
  | 'parede'
  | 'inimigo'
  | 'vida_zerada'
  | 'limite_de_passos'

export interface Evento {
  bloco: { tipo: string; ref?: string }
  personagem: Personagem
  veredito: Veredito
  casas?: Casa[]
}

export interface FaseResumo {
  id: string
  ordem: number
  nome: string
  conceito: string
  descricao: string
  porQueEntraAqui?: string
  disponivel: boolean
  novosRecursos?: string[]
}

export interface Fase {
  id: string
  ordem: number
  nome: string
  conceito: string
  enunciado: string
  dicaTutorial: string
  dica?: string | null
  temNeblina?: boolean
  temSorteio?: boolean
  senaoLiberado?: boolean
  largura: number
  altura: number
  casas: Casa[]
  blocosLiberados: Bloco[]
  inicio: Personagem
  limiteDePassos: number
  condicaoDeVitoria: 'chegar_no_destino'
  exibirOlhar?: boolean
  /** Caixas disponíveis na paleta (se, enquanto, repetir). */
  caixasLiberadas?: TipoCaixa[]
  /** Sensores e comparações disponíveis para encaixar na pergunta. */
  condicoesLiberadas?: Condicao[]
}

export interface Progresso {
  fasesConcluidas: string[]
  talento: string | null
}

export interface Resultado {
  eventos: Evento[]
  veredito: Veredito
  personagem: Personagem
  programa: Instrucao[]
  aviso?: string
}

