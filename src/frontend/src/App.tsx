import { useCallback, useEffect, useState, type DragEvent } from 'react'
import './App.css'
import {
  JOGADOR_LOCAL_ID,
  abrirTentativaNaApi,
  buscarFaseNaApi,
  buscarProgressoDoJogador,
  casasVisiveisComTalento,
  TALENTO_QUE_REVELA_ARMADILHAS,
  escolherTalentoNaApi,
  nomeDoTalento,
  talentoPodeSerEscolhido,
  TALENTOS,
  executarTentativaNaApi,
  fasePodeSerJogada,
  itensDaPaletaDeBlocosLiberados,
  listarFasesDaApi,
} from './apiFases'
import { iconeBloco, mensagemVeredito, rotuloBloco } from './dadosFase1'
import { fraseDoPasso, nomeDoItem } from './narracao'
import {
  FOLHA_PRINCIPAL,
  NOME_DE_ROTINA_MAX,
  alterarFolha,
  criarRotina,
  folhaDoNo,
  folhasVazias,
  montarPrograma,
  nomesDasRotinasDasFolhas,
  nosDaFolha,
  problemaNoNomeDaRotina,
  removerRotina,
  type Folhas,
} from './folhas'
import { Coracao, Coruja, Espada, Estrela, Item, Livro, Medalha } from './Sprites'
import { TabuleiroMapa, faseMostraOlhar, tentativaTemNeblina } from './Mapa'
import {
  LISTA_RAIZ,
  adicionarSenaoSe,
  alternarSenao,
  chaveCondicao,
  condicaoDaPergunta,
  contarBlocos,
  criarNo,
  definirCondicao,
  definirNomeDaRotina,
  definirVezes,
  encaixarCondicao,
  deslocarNo,
  encontrarNo,
  inserirNo,
  moverNo,
  paraArvore,
  perguntasVazias,
  podeEncaixar,
  removerNo,
  removerRamo,
  rotuloCaixa,
  rotuloCondicao,
  type ItemPaleta,
  type NoPrograma,
} from './programa'
import {
  MIME_CONDICAO,
  MIME_CORPO,
  MIME_NO,
  Programador,
  iniciarArrasteItem,
  type AcoesProgramador,
  type Alvo,
  type Arrastando,
  type Destino,
} from './Programador'
import type { Casa, Fase, FaseResumo, Personagem, Resultado, Tentativa } from './tipos'

type AbaAtiva = 'jogo' | 'trilha'

const PASSO_ANIMACAO_MS = 520
const MAXIMO_DE_CORACOES = 6
const LIMITE_DE_SORTEIOS = 8
const MAIOR_SEMENTE = 2147483647
const ALVO_RAIZ: Alvo = { encaixe: 'corpo', listaId: LISTA_RAIZ }

function esperar(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function sementeAleatoria() {
  return 1 + Math.floor(Math.random() * MAIOR_SEMENTE)
}

function copiarPersonagem(personagem: Personagem): Personagem {
  return { ...personagem, posicao: { ...personagem.posicao }, alforje: [...personagem.alforje] }
}

function iconeDaPaleta(item: ItemPaleta): string {
  if (item.categoria === 'acao') return iconeBloco(item.bloco)
  if (item.categoria === 'caixa') return item.caixa === 'se' ? '⑂' : '⟳'
  return '?'
}

function rotuloDaPaleta(item: ItemPaleta): string {
  if (item.categoria === 'acao') return rotuloBloco(item.bloco)
  if (item.categoria === 'caixa') return rotuloCaixa(item.caixa)
  return rotuloCondicao(item.condicao)
}

function chaveDaPaleta(item: ItemPaleta): string {
  if (item.categoria === 'acao') return JSON.stringify(item.bloco)
  if (item.categoria === 'caixa') return item.caixa
  return chaveCondicao(item.condicao)
}

const TITULO_DA_CATEGORIA = { acao: 'Ações', caixa: 'Caixas', condicao: 'Perguntas' } as const

function itensDaPaleta(fase: Fase, talento: string | null, rotinas: string[]): ItemPaleta[] {
  const itens = itensDaPaletaDeBlocosLiberados(
    fase.blocosLiberados,
    fase.caixasLiberadas ?? [],
    fase.condicoesLiberadas ?? [],
  ).filter(
    (item) =>
      item.categoria !== 'condicao' ||
      item.condicao.tipo !== 'sensor' ||
      item.condicao.sensor !== 'armadilha_frente' ||
      talento === TALENTO_QUE_REVELA_ARMADILHAS,
  )
  if (!(fase.caixasLiberadas ?? []).includes('rotina')) return itens
  return [
    ...itens.filter((item) => item.categoria !== 'caixa' || item.caixa !== 'rotina'),
    ...rotinas.map((nome): ItemPaleta => ({ categoria: 'acao', bloco: { tipo: 'chamar', nome } })),
  ]
}

function App() {
  const [abaAtiva, setAbaAtiva] = useState<AbaAtiva>('jogo')
  const [fases, setFases] = useState<FaseResumo[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erroApi, setErroApi] = useState<string | null>(null)
  const [faseAtual, setFaseAtual] = useState<Fase | null>(null)
  const [tentativaAberta, setTentativaAberta] = useState<Tentativa | null>(null)
  const [folhas, setFolhas] = useState<Folhas>(folhasVazias)
  const [folhaAtiva, setFolhaAtiva] = useState<string>(FOLHA_PRINCIPAL)
  const [criandoRotina, setCriandoRotina] = useState(false)
  const [nomeDaNovaRotina, setNomeDaNovaRotina] = useState('')
  const [erroDaNovaRotina, setErroDaNovaRotina] = useState<string | null>(null)
  const [alvo, setAlvo] = useState<Alvo>(ALVO_RAIZ)
  const [arrastando, setArrastando] = useState<Arrastando>(null)
  const [avisoEncaixe, setAvisoEncaixe] = useState<string | null>(null)
  const [personagem, setPersonagem] = useState<Personagem | null>(null)
  const [executando, setExecutando] = useState(false)
  const [refAtiva, setRefAtiva] = useState<string | null>(null)
  const [ultimoResultado, setUltimoResultado] = useState<Resultado | null>(null)
  const [fasesConcluidas, setFasesConcluidas] = useState<string[]>([])
  const [talento, setTalento] = useState<string | null>(null)
  const [casasAnimadas, setCasasAnimadas] = useState<Casa[] | null>(null)
  const [passoAPasso, setPassoAPasso] = useState<{ resultado: Resultado; indice: number } | null>(null)
  const [animando, setAnimando] = useState(false)
  const [fala, setFala] = useState('')

  const faseConcluida = faseAtual ? fasesConcluidas.includes(faseAtual.id) : false
  const mostrarOlhar = faseAtual ? faseMostraOlhar(faseAtual) : false
  const neblinaAtiva = tentativaAberta
    ? tentativaTemNeblina(tentativaAberta.faseId, tentativaAberta.temNeblina)
    : false
  const temSorteioNaFase = Boolean(faseAtual?.temSorteio)
  const programa = montarPrograma(folhas)
  const nosDaFolhaAtiva = nosDaFolha(folhas, folhaAtiva)
  const rotinasLiberadas = Boolean(faseAtual?.caixasLiberadas?.includes('rotina'))
  const totalBlocos = contarBlocos(programa)
  const vazias = perguntasVazias(programa)
  const podeExecutar = Boolean(tentativaAberta) && !animando && totalBlocos > 0 && vazias === 0
  const paleta = faseAtual ? itensDaPaleta(faseAtual, talento, nomesDasRotinasDasFolhas(folhas)) : []

  const abrirFaseDaApi = useCallback(async (faseId: string, limparBlocos: boolean = true) => {
    setCarregando(true)
    setErroApi(null)
    try {
      const faseCarregada = await buscarFaseNaApi(faseId)
      const novaTentativa = await abrirTentativaNaApi(faseCarregada, undefined, [])
      setFaseAtual(faseCarregada)
      setTentativaAberta(novaTentativa)
      if (limparBlocos) {
        setFolhas(folhasVazias())
        setFolhaAtiva(FOLHA_PRINCIPAL)
        setCriandoRotina(false)
        setAlvo(ALVO_RAIZ)
      }
      setUltimoResultado(null)
      setRefAtiva(null)
      setAvisoEncaixe(null)
      setCasasAnimadas(null)
      setPassoAPasso(null)
      setExecutando(false)
      setFala('')
      setPersonagem({
        ...novaTentativa.inicio,
        posicao: { ...novaTentativa.inicio.posicao },
        alforje: [...novaTentativa.inicio.alforje],
      })
    } catch (erro) {
      setFaseAtual(null)
      setTentativaAberta(null)
      setPersonagem(null)
      setErroApi(
        erro instanceof Error ? erro.message : 'Não foi possível carregar a fase na API.',
      )
    } finally {
      setCarregando(false)
    }
  }, [])

  const escolherTalento = async (escolhido: string) => {
    try {
      const progresso = await escolherTalentoNaApi(escolhido, JOGADOR_LOCAL_ID)
      setTalento(progresso.talento)
      setFasesConcluidas(progresso.fasesConcluidas)
    } catch (erro) {
      setErroApi(erro instanceof Error ? erro.message : 'Não foi possível escolher o talento.')
    }
  }

  const carregarCatalogoInicial = useCallback(async () => {
    setCarregando(true)
    setErroApi(null)
    try {
      const [lista, progresso] = await Promise.all([
        listarFasesDaApi(),
        buscarProgressoDoJogador(JOGADOR_LOCAL_ID),
      ])
      setFases(lista)
      setFasesConcluidas(progresso.fasesConcluidas)
      setTalento(progresso.talento)
      if (lista.length === 0) {
        setFaseAtual(null)
        setTentativaAberta(null)
        setPersonagem(null)
        setErroApi('Nenhuma fase cadastrada foi devolvida pela API.')
        return
      }
      const jogaveis = lista.filter((f) => fasePodeSerJogada(f, lista, progresso.fasesConcluidas))
      const primeira =
        jogaveis.find((f) => !progresso.fasesConcluidas.includes(f.id)) ?? jogaveis[0] ?? lista[0]
      await abrirFaseDaApi(primeira.id, true)
    } catch (erro) {
      setFases([])
      setFaseAtual(null)
      setTentativaAberta(null)
      setPersonagem(null)
      setErroApi(
        erro instanceof Error ? erro.message : 'Não foi possível conectar à API de fases.',
      )
      setCarregando(false)
    }
  }, [abrirFaseDaApi])

  useEffect(() => {
    void carregarCatalogoInicial()
  }, [carregarCatalogoInicial])

  async function sortearOutroMapa() {
    if (animando || !faseAtual || !tentativaAberta) return
    setErroApi(null)
    const mapaAtual = JSON.stringify([tentativaAberta.largura, tentativaAberta.casas])
    try {
      let novaTentativa = await abrirTentativaNaApi(faseAtual, sementeAleatoria(), paraArvore(programa))
      for (let tentativas = 1; tentativas < LIMITE_DE_SORTEIOS; tentativas++) {
        if (JSON.stringify([novaTentativa.largura, novaTentativa.casas]) !== mapaAtual) break
        novaTentativa = await abrirTentativaNaApi(faseAtual, sementeAleatoria(), paraArvore(programa))
      }
      setTentativaAberta(novaTentativa)
      setUltimoResultado(null)
      setRefAtiva(null)
      setAvisoEncaixe(null)
      setCasasAnimadas(null)
      setPassoAPasso(null)
      setExecutando(false)
      setFala('')
      setPersonagem(copiarPersonagem(novaTentativa.inicio))
    } catch (erro) {
      setErroApi(erro instanceof Error ? erro.message : 'Não foi possível sortear outro mapa.')
    }
  }

  function selecionarFase(faseId: string) {
    if (animando) return
    const resumo = fases.find((f) => f.id === faseId)
    if (!resumo || !fasePodeSerJogada(resumo, fases, fasesConcluidas)) {
      setAbaAtiva('trilha')
      return
    }
    setAbaAtiva('jogo')
    void abrirFaseDaApi(faseId, true)
  }

  function alterarArvore(f: (atual: NoPrograma[]) => NoPrograma[]) {
    if (executando) return
    setFolhas((atual) => alterarFolha(atual, folhaAtiva, f))
    setAvisoEncaixe(null)
  }

  function abrirFolha(folha: string) {
    if (executando) return
    setFolhaAtiva(folha)
    setAlvo(ALVO_RAIZ)
    setAvisoEncaixe(null)
  }

  function confirmarNovaRotina() {
    if (executando) return
    const problema = problemaNoNomeDaRotina(folhas, nomeDaNovaRotina)
    if (problema) {
      setErroDaNovaRotina(problema)
      return
    }
    const criada = criarRotina(folhas, nomeDaNovaRotina)
    setFolhas(criada.folhas)
    setFolhaAtiva(criada.id)
    setAlvo(ALVO_RAIZ)
    setCriandoRotina(false)
    setNomeDaNovaRotina('')
    setErroDaNovaRotina(null)
  }

  function cancelarNovaRotina() {
    setCriandoRotina(false)
    setNomeDaNovaRotina('')
    setErroDaNovaRotina(null)
  }

  function apagarRotina(id: string) {
    if (executando) return
    setFolhas((atual) => removerRotina(atual, id))
    if (folhaAtiva === id) setFolhaAtiva(FOLHA_PRINCIPAL)
    setAlvo(ALVO_RAIZ)
  }

  /** Encaixa um item da paleta num destino, respeitando pergunta × corpo. */
  function encaixarItem(item: ItemPaleta, destino: Destino) {
    if (!podeEncaixar(item.categoria, destino.encaixe)) {
      setAvisoEncaixe(
        item.categoria === 'condicao'
          ? 'Sensores e comparações encaixam só na pergunta de uma caixa (se, senão se, enquanto).'
          : 'Ações e caixas encaixam só no corpo. A pergunta recebe apenas um sensor ou uma comparação.',
      )
      return
    }
    if (item.categoria === 'condicao' && destino.encaixe === 'pergunta') {
      alterarArvore((atual) =>
        definirCondicao(
          atual,
          destino.perguntaId,
          encaixarCondicao(condicaoDaPergunta(atual, destino.perguntaId), item.condicao),
        ),
      )
      return
    }
    if (destino.encaixe === 'corpo') {
      const novo = criarNo(item)
      alterarArvore((atual) => inserirNo(atual, destino.listaId, destino.indice, novo))
      // Uma caixa recém-criada já fica pronta para receber a pergunta.
      if (novo.tipo === 'se') setAlvo({ encaixe: 'pergunta', perguntaId: novo.ramos[0].id })
      if (novo.tipo === 'enquanto') setAlvo({ encaixe: 'pergunta', perguntaId: novo.id })
    }
  }

  /** Clique na paleta: insere no alvo selecionado (fim do corpo ou pergunta). */
  function clicarItemPaleta(item: ItemPaleta) {
    if (executando) return
    if (alvo.encaixe === 'pergunta') {
      encaixarItem(item, alvo)
      return
    }
    encaixarItem(item, { encaixe: 'corpo', listaId: alvo.listaId, indice: Number.MAX_SAFE_INTEGER })
  }

  function soltar(destino: Destino, dados: DataTransfer) {
    setArrastando(null)
    if (executando) return
    const idMovido = dados.getData(MIME_NO)
    if (idMovido) {
      if (destino.encaixe === 'corpo') {
        alterarArvore((atual) => moverNo(atual, idMovido, destino.listaId, destino.indice))
      }
      return
    }
    const bruto = dados.getData(MIME_CONDICAO) || dados.getData(MIME_CORPO)
    if (!bruto) return
    try {
      encaixarItem(JSON.parse(bruto) as ItemPaleta, destino)
    } catch {
      // Ignora payload inválido
    }
  }

  const acoesProgramador: AcoesProgramador = {
    soltar,
    selecionarAlvo: (novo) => {
      if (executando) return
      setAlvo(novo)
      setAvisoEncaixe(null)
    },
    remover: (id) => {
      alterarArvore((atual) => removerNo(atual, id))
      setAlvo(ALVO_RAIZ)
    },
    deslocar: (id, delta) => alterarArvore((atual) => deslocarNo(atual, id, delta)),
    retirarCondicao: (perguntaId) => alterarArvore((atual) => definirCondicao(atual, perguntaId, null)),
    adicionarSenaoSe: (seId) => alterarArvore((atual) => adicionarSenaoSe(atual, seId)),
    removerRamo: (seId, ramoId) => {
      alterarArvore((atual) => removerRamo(atual, seId, ramoId))
      setAlvo(ALVO_RAIZ)
    },
    alternarSenao: (seId) => {
      alterarArvore((atual) => alternarSenao(atual, seId))
      setAlvo(ALVO_RAIZ)
    },
    definirVezes: (id, vezes) => alterarArvore((atual) => definirVezes(atual, id, vezes)),
    definirNome: (id, nome) => alterarArvore((atual) => definirNomeDaRotina(atual, id, nome)),
    arrastarNo: (evento, id) => {
      if (executando) return
      evento.dataTransfer.effectAllowed = 'move'
      evento.dataTransfer.setData(MIME_NO, id)
      setArrastando('corpo')
    },
    fimArraste: () => setArrastando(null),
  }

  function iniciarArrasteDaPaleta(evento: DragEvent<HTMLDivElement>, item: ItemPaleta) {
    if (executando) return
    iniciarArrasteItem(evento, item)
    setArrastando(item.categoria === 'condicao' ? 'condicao' : 'corpo')
  }

  function limparProgramador() {
    if (executando) return
    setFolhas((atual) => alterarFolha(atual, folhaAtiva, () => []))
    setAlvo(ALVO_RAIZ)
    setAvisoEncaixe(null)
    setUltimoResultado(null)
    setRefAtiva(null)
    resetarPosicaoPersonagem()
  }

  function resetarPosicaoPersonagem() {
    setCasasAnimadas(null)
    if (!tentativaAberta) return
    setPersonagem({
      ...tentativaAberta.inicio,
      posicao: { ...tentativaAberta.inicio.posicao },
      alforje: [...tentativaAberta.inicio.alforje],
    })
  }

  function aplicarEvento(resultado: Resultado, indice: number) {
    if (!tentativaAberta) return
    const evento = resultado.eventos[indice]
    const anterior = indice === 0 ? tentativaAberta.inicio : resultado.eventos[indice - 1].personagem
    const no = evento.bloco.ref ? encontrarNo(programa, evento.bloco.ref) : null
    const folhaDoPasso = evento.bloco.ref ? folhaDoNo(folhas, evento.bloco.ref) : null
    if (folhaDoPasso) setFolhaAtiva(folhaDoPasso)
    setRefAtiva(evento.bloco.ref ?? null)
    if (evento.casas) setCasasAnimadas(evento.casas.map((casa) => ({ ...casa })))
    setPersonagem(copiarPersonagem(evento.personagem))
    const casasAntes =
      indice === 0 ? tentativaAberta.casas : (resultado.eventos[indice - 1].casas ?? tentativaAberta.casas)
    setFala(fraseDoPasso(no, anterior, evento.personagem, casasAntes, evento.casas ?? casasAntes))
  }

  async function concluirExecucao(resultado: Resultado) {
    setPersonagem(copiarPersonagem(resultado.personagem))
    setRefAtiva(null)
    setFala('')
    setPassoAPasso(null)
    setExecutando(false)
    setUltimoResultado(resultado)
    if (resultado.veredito !== 'vitoria' || !faseAtual) return
    try {
      const progressoAtualizado = await buscarProgressoDoJogador(JOGADOR_LOCAL_ID)
      setFasesConcluidas(progressoAtualizado.fasesConcluidas)
      setTalento(progressoAtualizado.talento)
    } catch {
      setFasesConcluidas((atual) => (atual.includes(faseAtual.id) ? atual : [...atual, faseAtual.id]))
    }
  }

  async function pedirExecucao(): Promise<Resultado | null> {
    if (!tentativaAberta) return null
    setExecutando(true)
    setErroApi(null)
    setUltimoResultado(null)
    setRefAtiva(null)
    resetarPosicaoPersonagem()
    try {
      return await executarTentativaNaApi(tentativaAberta, paraArvore(programa))
    } catch (erro) {
      setExecutando(false)
      setErroApi(
        erro instanceof Error ? erro.message : 'Não foi possível executar o programa: a API não respondeu.',
      )
      return null
    }
  }

  async function executarPlay() {
    if (!podeExecutar) return
    setAnimando(true)
    try {
      let resultado = passoAPasso?.resultado ?? null
      let inicio = passoAPasso ? passoAPasso.indice + 1 : 0
      if (!resultado) {
        resultado = await pedirExecucao()
        if (!resultado) return
        inicio = 0
        await esperar(260)
      }
      for (let i = inicio; i < resultado.eventos.length; i++) {
        aplicarEvento(resultado, i)
        await esperar(PASSO_ANIMACAO_MS)
      }
      await concluirExecucao(resultado)
    } finally {
      setAnimando(false)
    }
  }

  async function mostrarPasso(resultado: Resultado, indice: number) {
    aplicarEvento(resultado, indice)
    if (indice < resultado.eventos.length - 1) {
      setPassoAPasso({ resultado, indice })
      return
    }
    setAnimando(true)
    try {
      await esperar(PASSO_ANIMACAO_MS)
      await concluirExecucao(resultado)
    } finally {
      setAnimando(false)
    }
  }

  async function executarUmPasso() {
    if (!podeExecutar) return
    if (passoAPasso) {
      await mostrarPasso(passoAPasso.resultado, passoAPasso.indice + 1)
      return
    }
    setAnimando(true)
    const resultado = await pedirExecucao()
    setAnimando(false)
    if (!resultado) return
    if (resultado.eventos.length === 0) {
      await concluirExecucao(resultado)
      return
    }
    await mostrarPasso(resultado, 0)
  }

  function recomecar() {
    if (animando) return
    setPassoAPasso(null)
    setExecutando(false)
    setUltimoResultado(null)
    setRefAtiva(null)
    setFala('')
    resetarPosicaoPersonagem()
  }

  const parouNoMarcoX =
    Boolean(tentativaAberta) &&
    ultimoResultado?.veredito === 'sem_vitoria' &&
    Boolean(
      tentativaAberta?.casas[
        ultimoResultado.personagem.posicao.y * tentativaAberta.largura +
          ultimoResultado.personagem.posicao.x
      ]?.marco,
    )

  const feedback = ultimoResultado
    ? mensagemVeredito(ultimoResultado.veredito, parouNoMarcoX)
    : null

  const vidaAtual = personagem?.vida ?? 0
  const espacosDoAlforje = Math.max(personagem?.capacidadeDoAlforje ?? 0, personagem?.alforje.length ?? 0)
  const alforjeVisivel = espacosDoAlforje > 0
  const legendaDoPlay = animando
    ? 'Rodando o programa...'
    : passoAPasso
      ? 'Aperte "Um passo" para seguir ou Play para ir até o fim.'
      : totalBlocos === 0
        ? 'Coloque pelo menos um bloco no programa para jogar.'
        : vazias > 0
          ? `Falta encaixar uma pergunta em ${vazias} caixa(s).`
          : 'Aperte Play para ver o programa rodar.'

  return (
    <div className="app">
      <header className="topo">
        <div className="marca">
          <Livro className="marca-livro" />
          <div>
            <span className="marca-nome">Almanak</span>
            <span className="marca-sub">Aventura de programação</span>
          </div>
        </div>

        <nav className="abas" aria-label="Navegação principal">
          <button
            type="button"
            className={`aba ${abaAtiva === 'jogo' ? 'ativa' : ''}`}
            onClick={() => setAbaAtiva('jogo')}
          >
            Jogar
          </button>
          <button
            type="button"
            className={`aba ${abaAtiva === 'trilha' ? 'ativa' : ''}`}
            onClick={() => setAbaAtiva('trilha')}
          >
            Trilha das fases
          </button>
        </nav>

        <ol className="trilha" aria-label="Fases">
          {fases.map((fase) => {
            const concluida = fasesConcluidas.includes(fase.id)
            const jogavel = fasePodeSerJogada(fase, fases, fasesConcluidas)
            const atual = fase.id === faseAtual?.id
            return (
              <li key={fase.id}>
                <button
                  type="button"
                  disabled={!jogavel || animando}
                  className={`pedra ${atual ? 'atual' : ''} ${concluida ? 'feita' : ''} ${!jogavel ? 'trancada' : ''}`}
                  onClick={() => selecionarFase(fase.id)}
                  title={`Fase ${fase.ordem}: ${fase.nome} (${fase.conceito})`}
                  aria-label={`Fase ${fase.ordem}: ${fase.nome}${concluida ? ', concluída' : ''}${!jogavel ? ', trancada' : ''}`}
                >
                  {fase.ordem}
                </button>
              </li>
            )
          })}
        </ol>

        <div className="status">
          <div className="status-item status-vida" aria-label={`Vida ${vidaAtual}`} title="Vida">
            {vidaAtual > MAXIMO_DE_CORACOES ? (
              <>
                <Coracao className="status-icone" />
                <strong>{vidaAtual}</strong>
              </>
            ) : (
              Array.from({ length: vidaAtual }, (_, i) => <Coracao key={i} className="status-icone" />)
            )}
          </div>
          <div className="status-item status-ataque" title="Ataque">
            <Espada className="status-icone" />
            <strong aria-label={`Ataque ${personagem?.ataque ?? 0}`}>{personagem?.ataque ?? '—'}</strong>
          </div>
          {alforjeVisivel && personagem && (
            <div
              className="status-item status-alforje"
              title="Alforje"
              aria-label={`Alforje: ${personagem.alforje.length ? personagem.alforje.map(nomeDoItem).join(', ') : 'vazio'}`}
            >
              {Array.from({ length: espacosDoAlforje }, (_, i) => (
                <span key={i} className={`alforje-espaco ${personagem.alforje[i] ? 'cheio' : ''}`}>
                  {personagem.alforje[i] && <Item conteudo={personagem.alforje[i]} className="status-icone" />}
                </span>
              ))}
            </div>
          )}
          <div className="status-item status-talento" title="Talento">
            <Medalha className="status-icone" />
            <strong>{nomeDoTalento(talento)}</strong>
          </div>
        </div>
      </header>

      {erroApi && (
        <div className="aviso aviso-erro" role="alert">
          <div>
            <strong>Não deu para falar com o servidor</strong>
            <p>{erroApi}</p>
          </div>
          <button
            type="button"
            className="botao botao-branco"
            onClick={() => {
              if (faseAtual) {
                void abrirFaseDaApi(faseAtual.id, false)
              } else {
                void carregarCatalogoInicial()
              }
            }}
          >
            Tentar de novo
          </button>
        </div>
      )}

      {talentoPodeSerEscolhido(fases, fasesConcluidas, talento) && (
        <div className="aviso aviso-talento" role="region" aria-label="Escolha do talento">
          <Medalha className="aviso-icone" />
          <div>
            <strong>Escolha seu talento!</strong>
            <p>A porta lacrada caiu. O talento é para sempre: não dá para trocar depois.</p>
          </div>
          <div className="talentos">
            {TALENTOS.map((opcao) => (
              <button
                key={opcao.id}
                type="button"
                className="talento"
                onClick={() => void escolherTalento(opcao.id)}
              >
                <span>{opcao.nome}</span>
                <small>{opcao.descricao}</small>
              </button>
            ))}
          </div>
        </div>
      )}

      {abaAtiva === 'trilha' ? (
        <main className="trilha-pagina">
          <div className="trilha-cabecalho">
            <div>
              <h1>Trilha das fases</h1>
              <p>Cada fase vencida libera a próxima e traz blocos novos para o seu programa.</p>
            </div>
            <button type="button" className="botao botao-azul" onClick={() => setAbaAtiva('jogo')}>
              {faseAtual ? `Voltar para a fase ${faseAtual.ordem}` : 'Voltar ao jogo'}
            </button>
          </div>

          {carregando && fases.length === 0 ? (
            <div className="cartao-estado">Carregando as fases...</div>
          ) : fases.length === 0 ? (
            <div className="cartao-estado">Nenhuma fase disponível agora. Confira se o servidor está ligado.</div>
          ) : (
            <div className="trilha-grade">
              {fases.map((item) => {
                const concluida = fasesConcluidas.includes(item.id)
                const jogavel = fasePodeSerJogada(item, fases, fasesConcluidas)
                return (
                  <article
                    key={item.id}
                    className={`cartao-fase ${jogavel ? 'aberta' : 'trancada'} ${concluida ? 'feita' : ''}`}
                  >
                    <div className="cartao-fase-topo">
                      <span className="cartao-fase-numero">{item.ordem}</span>
                      <span className="etiqueta">{item.conceito}</span>
                      {concluida && <Estrela className="cartao-fase-estrela" rotulo="Concluída" />}
                    </div>
                    <h2>{item.nome}</h2>
                    <p>{item.descricao}</p>
                    {jogavel ? (
                      <button type="button" className="botao botao-verde" onClick={() => selecionarFase(item.id)}>
                        {concluida ? 'Jogar de novo' : 'Jogar agora'}
                      </button>
                    ) : (
                      <span className="cartao-fase-trancada">Vença a fase {item.ordem - 1} para abrir</span>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </main>
      ) : !faseAtual || !tentativaAberta || !personagem ? (
        <main className="trilha-pagina">
          <div className="cartao-estado">
            {carregando ? (
              'Carregando a fase...'
            ) : (
              <>
                <p>Não foi possível abrir a fase. Confira se o servidor está ligado.</p>
                <button type="button" className="botao botao-azul" onClick={() => void carregarCatalogoInicial()}>
                  Carregar de novo
                </button>
              </>
            )}
          </div>
        </main>
      ) : (
        <main className="mesa">
          <section className="painel painel-programa" aria-label="Meu programa">
            <header className="painel-topo">
              <h2>Meu programa</h2>
              <div className="painel-topo-direita">
                <span className="contador" title="Blocos no programa e limite de passos da fase">
                  {totalBlocos} blocos · até {tentativaAberta.limiteDePassos} passos
                </span>
                <button
                  type="button"
                  className="botao-pequeno"
                  onClick={limparProgramador}
                  disabled={executando || nosDaFolhaAtiva.length === 0}
                >
                  Limpar
                </button>
              </div>
            </header>

            {rotinasLiberadas && (
              <div className="folhas">
                <div className="folhas-abas" role="tablist" aria-label="Folhas do programa">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={folhaAtiva === FOLHA_PRINCIPAL}
                    className={`folha-aba ${folhaAtiva === FOLHA_PRINCIPAL ? 'ativa' : ''}`}
                    onClick={() => abrirFolha(FOLHA_PRINCIPAL)}
                  >
                    Principal
                  </button>
                  {folhas.rotinas.map((rotina) => (
                    <span key={rotina.id} className={`folha-aba folha-aba-rotina ${folhaAtiva === rotina.id ? 'ativa' : ''}`}>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={folhaAtiva === rotina.id}
                        className="folha-aba-nome"
                        onClick={() => abrirFolha(rotina.id)}
                      >
                        {rotina.nome}
                      </button>
                      <button
                        type="button"
                        className="folha-aba-apagar"
                        aria-label={`Apagar a rotina ${rotina.nome}`}
                        title="Apagar a rotina e as chamadas a ela"
                        disabled={executando}
                        onClick={() => apagarRotina(rotina.id)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  {!criandoRotina && (
                    <button
                      type="button"
                      className="folha-aba folha-aba-nova"
                      disabled={executando}
                      onClick={() => setCriandoRotina(true)}
                    >
                      + Nova rotina
                    </button>
                  )}
                </div>
                {criandoRotina && (
                  <form
                    className="nova-rotina"
                    onSubmit={(e) => {
                      e.preventDefault()
                      confirmarNovaRotina()
                    }}
                  >
                    <input
                      type="text"
                      autoFocus
                      maxLength={NOME_DE_ROTINA_MAX}
                      value={nomeDaNovaRotina}
                      placeholder="Nome da rotina"
                      aria-label="Nome da nova rotina"
                      onChange={(e) => {
                        setNomeDaNovaRotina(e.target.value)
                        setErroDaNovaRotina(null)
                      }}
                    />
                    <button type="submit" className="botao-pequeno">
                      Criar
                    </button>
                    <button type="button" className="botao-pequeno" onClick={cancelarNovaRotina}>
                      Cancelar
                    </button>
                    {erroDaNovaRotina && (
                      <span className="nova-rotina-erro" role="alert">
                        {erroDaNovaRotina}
                      </span>
                    )}
                  </form>
                )}
                {folhaAtiva !== FOLHA_PRINCIPAL && (
                  <p className="folha-explicacao">
                    Esta folha é o corpo da rotina. Tudo o que estiver aqui roda a cada bloco “chamar” na folha principal.
                  </p>
                )}
              </div>
            )}

            <div className="programa-folha">
              <Programador
                nos={nosDaFolhaAtiva}
                acoes={acoesProgramador}
                desabilitado={executando}
                refAtiva={refAtiva}
                alvo={alvo}
                arrastando={arrastando}
                senaoLiberado={Boolean(faseAtual?.senaoLiberado)}
              />
            </div>

            <p className={`painel-rodape ${avisoEncaixe ? 'aviso-encaixe' : ''}`} role={avisoEncaixe ? 'alert' : undefined}>
              {avisoEncaixe ??
                (alvo.encaixe === 'pergunta'
                  ? 'Pergunta escolhida: clique numa pergunta verde da caixa de blocos.'
                  : 'Clique num espaço do programa para escolher onde os blocos clicados entram.')}
            </p>
          </section>

          <section className="palco" aria-label="Mapa">
            <div className="missao">
              <Coruja className="missao-coruja boia" />
              <div className="missao-texto">
                <div className="missao-titulo">
                  <h1>
                    Fase {faseAtual.ordem} · {faseAtual.nome}
                  </h1>
                  <span className="etiqueta">{faseAtual.conceito}</span>
                  {faseConcluida && (
                    <span className="etiqueta etiqueta-feita">
                      <Estrela className="etiqueta-icone" /> vencida
                    </span>
                  )}
                </div>
                <p>{faseAtual.enunciado}</p>
                {faseAtual.dicaTutorial.trim().length > 0 && (
                  <details className="missao-dica">
                    <summary>Ver dica</summary>
                    <p>{faseAtual.dicaTutorial}</p>
                  </details>
                )}
              </div>
            </div>

            <div className="mapa-barra">
              {neblinaAtiva && <span className="etiqueta etiqueta-neblina">Neblina: só dá para ver pertinho</span>}
              {temSorteioNaFase && (
                <>
                  <button
                    type="button"
                    className="botao-pequeno"
                    disabled={animando}
                    onClick={() => void sortearOutroMapa()}
                  >
                    Sortear outro mapa
                  </button>
                </>
              )}
            </div>

            <div className="mapa-area">
              <TabuleiroMapa
                tentativa={{
                  ...tentativaAberta,
                  casas: casasVisiveisComTalento(casasAnimadas ?? tentativaAberta.casas, talento),
                }}
                personagem={personagem}
                executando={animando}
                mostrarOlhar={mostrarOlhar}
                neblinaAtiva={neblinaAtiva}
              />
              {ultimoResultado?.veredito === 'vitoria' && (
                <div className="vitoria" role="status">
                  <div className="vitoria-cartao">
                    <strong>Chegou!</strong>
                    <div className="vitoria-estrelas">
                      <Estrela className="vitoria-estrela" />
                      <Estrela className="vitoria-estrela" />
                      <Estrela className="vitoria-estrela" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="controles">
              <button
                type="button"
                className="botao botao-play"
                onClick={() => void executarPlay()}
                disabled={!podeExecutar}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" className="botao-play-icone">
                  <path d="M6 4l14 8-14 8z" fill="currentColor" />
                </svg>
                Play
              </button>
              <button
                type="button"
                className="botao botao-azul"
                onClick={() => void executarUmPasso()}
                disabled={!podeExecutar}
              >
                Um passo
              </button>
              <button type="button" className="botao botao-branco" onClick={recomecar} disabled={animando}>
                Recomeçar
              </button>
            </div>
            <p className="fala" aria-live="polite">
              {fala || legendaDoPlay}
            </p>

            {feedback && (
              <div className={`veredito veredito-${feedback.tom}`} role="status">
                <div>
                  <strong>{feedback.titulo}</strong>
                  <p>{feedback.detalhe}</p>
                </div>
                <button type="button" className="botao botao-branco" onClick={recomecar}>
                  {ultimoResultado?.veredito === 'vitoria' ? 'Jogar de novo' : 'Arrumar o programa'}
                </button>
              </div>
            )}
          </section>

          <aside className="painel painel-blocos" aria-label="Blocos">
            <header className="painel-topo">
              <h2>Blocos</h2>
            </header>
            <p className="painel-ajuda">Arraste para o programa ou clique para colocar no espaço escolhido.</p>
            <div className="blocos-lista">
              {(['acao', 'caixa', 'condicao'] as const).map((categoria) => {
                const itens = paleta.filter((item) => item.categoria === categoria)
                if (itens.length === 0) return null
                return (
                  <div className="blocos-grupo" key={categoria}>
                    <h3 className={`blocos-titulo titulo-${categoria}`}>{TITULO_DA_CATEGORIA[categoria]}</h3>
                    <div className="blocos-itens">
                      {itens.map((item) => (
                        <div
                          key={chaveDaPaleta(item)}
                          draggable={!executando}
                          onDragStart={(e) => iniciarArrasteDaPaleta(e, item)}
                          onDragEnd={() => setArrastando(null)}
                          onClick={() => clicarItemPaleta(item)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              clicarItemPaleta(item)
                            }
                          }}
                          role="button"
                          tabIndex={executando ? -1 : 0}
                          aria-disabled={executando}
                          className={`bloco bloco-${item.categoria} ${executando ? 'desligado' : ''}`}
                        >
                          <span className="bloco-icone" aria-hidden="true">
                            {iconeDaPaleta(item)}
                          </span>
                          <span className="bloco-nome">{rotuloDaPaleta(item)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </aside>
        </main>
      )}
    </div>
  )
}

export default App
