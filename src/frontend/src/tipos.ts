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
  /** Porta que, aberta, vira o próprio destino. */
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
  /** Presente só nas fases em que o alforje existe. */
  capacidadeDoAlforje?: number
  /** Item equipado, que soma dano ao ataque. */
  mao?: string | null
}

export type Bloco =
  | { tipo: 'mover'; direcao: DirecaoMovimento }
  | { tipo: 'virar'; sentido: 'esquerda' | 'direita' }
  | { tipo: 'avancar' }
  | { tipo: 'atacar' }
  | { tipo: 'pegar' }
  | { tipo: 'usar'; item: string }
  | { tipo: 'recuar' }

export interface BlocoInstancia {
  id: string
  bloco: Bloco
}

/* --------------------------------------------------------------------------
 * Árvore de blocos (programador com aninhamento)
 * Sensores e comparações ocupam só a pergunta de uma caixa.
 * Ações e chamadas de rotina ocupam só o corpo.
 * -------------------------------------------------------------------------- */

export type Sensor =
  | 'parede_frente'
  | 'inimigo_frente'
  | 'item_aqui'
  | 'destino'
  | 'armadilha_frente'
  | 'passagem_esquerda'

export type OperadorComparacao = '>=' | '<=' | '>' | '<' | '==' | '!='

export type Valor =
  | { tipo: 'valor'; nome: string }
  | { tipo: 'numero'; valor: number }
  | { tipo: 'soma'; esquerda: Valor; direita: Valor }

/** Mesma forma da `Expressao` do servidor; `null` é um encaixe ainda vazio. */
export type Condicao =
  | { tipo: 'sensor'; nome: Sensor }
  | { tipo: 'nao'; operando: Condicao | null }
  | { tipo: 'e' | 'ou'; esquerda: Condicao | null; direita: Condicao | null }
  | { tipo: 'comparacao'; operador: OperadorComparacao; esquerda: Valor; direita: Valor }
  | { tipo: 'alforje_contem'; item: string }

/** Nó da árvore enviada no Play, na mesma forma do `NoPrograma` do servidor. */
export type Instrucao =
  | Bloco
  | {
      tipo: 'se'
      pergunta: Condicao | null
      entao: Instrucao[]
      senaoSe?: { pergunta: Condicao | null; entao: Instrucao[] }[]
      senao?: Instrucao[]
    }
  | { tipo: 'enquanto'; pergunta: Condicao | null; corpo: Instrucao[] }
  | { tipo: 'repetir'; vezes: number; corpo: Instrucao[] }
  | { tipo: 'rotina'; nome: string; corpo: Instrucao[] }
  | { tipo: 'chamar'; nome: string }

/** `senao` é a caixa `se` que já nasce com o ramo `senão`; `rotina` abre uma nova folha. */
export type TipoCaixa = 'se' | 'senao' | 'enquanto' | 'repetir' | 'rotina'

export type Veredito =
  | 'sem_vitoria'
  | 'vitoria'
  | 'parede'
  | 'inimigo'
  | 'vida_zerada'
  | 'limite_de_passos'

/** Onde, na árvore enviada, está o bloco de um evento: `[2, 'corpo', 0, 'entao', 1]`. */
export type Caminho = (number | string)[]

export interface Evento {
  /** Ausente nos servidores que só emitem ações. */
  tipo?: 'acao' | 'ramo' | 'laco' | 'chamada'
  caminho?: Caminho
  bloco: Instrucao
  personagem: Personagem
  veredito: Veredito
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
  largura: number
  altura: number
  casas: Casa[]
  blocosLiberados: Bloco[]
  inicio: Personagem
  limiteDePassos: number
  condicaoDeVitoria: 'chegar_no_destino'
  temNeblina?: boolean
  exibirOlhar?: boolean
  /** Caixas disponíveis na paleta (se, enquanto, repetir). */
  caixasLiberadas?: TipoCaixa[]
  /** Sensores e comparações disponíveis para encaixar na pergunta. */
  condicoesLiberadas?: Condicao[]
  /** Valores que entram nos lados de uma comparação (vida, ataque…). */
  valoresLiberados?: Valor[]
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
  aviso?: 'repeticao_sem_fim'
}

