import { useCallback, useEffect, useState, type DragEvent } from 'react'
import './App.css'
import {
  JOGADOR_LOCAL_ID,
  abrirTentativaNaApi,
  buscarFaseNaApi,
  buscarProgressoDoJogador,
  escolherTalentoNaApi,
  executarTentativaNaApi,
  fasePodeSerJogada,
  itensDaPaletaDeBlocosLiberados,
  listarFasesDaApi,
} from './apiFases'
import { faseTemSorteio, iconeBloco, mensagemVeredito, rotuloBloco } from './dadosFase1'
import { EscolhaTalento, PainelPersonagem } from './PainelPersonagem'
import { nomeDoTalento } from './talentos'
import { TabuleiroMapa, faseMostraOlhar, tentativaTemNeblina } from './Mapa'
import {
  LISTA_RAIZ,
  adicionarSenaoSe,
  alternarSenao,
  chaveCondicao,
  contarBlocos,
  criarNo,
  definirCondicao,
  definirVezes,
  deslocarNo,
  inserirNo,
  localizarCaminho,
  montarPrograma,
  moverNo,
  novoId,
  perguntasVazias,
  podeEncaixar,
  problemaNasRotinas,
  proximoEncaixeVazio,
  removerChamadas,
  removerNo,
  removerRamo,
  rotuloCaixa,
  rotuloCondicao,
  type ItemPaleta,
  type NoPrograma,
  type Rotina,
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
import { casasDepoisDoEvento, casasVisiveis } from './reproducao'
import type { Casa, Fase, FaseResumo, Personagem, Resultado, Tentativa } from './tipos'

type AbaAtiva = 'jogo' | 'trilha'

const PASSO_ANIMACAO_MS = 520
/** Perguntas, voltas de laço e chamadas não gastam passo: passam mais rápido. */
const DECISAO_ANIMACAO_MS = 200
const ALVO_RAIZ: Alvo = { encaixe: 'corpo', listaId: LISTA_RAIZ }

function itensDaPaleta(fase: Fase, rotinas: Rotina[], talento: string | null): ItemPaleta[] {
  const itens = itensDaPaletaDeBlocosLiberados(
    fase.blocosLiberados,
    fase.caixasLiberadas ?? [],
    fase.condicoesLiberadas ?? [],
  )
  return [
    // O sensor de armadilha só existe para quem escolheu Olhar atento.
    ...itens.filter(
      (item) =>
        talento === 'olhar_atento' ||
        item.categoria !== 'condicao' ||
        item.condicao.tipo !== 'sensor' ||
        item.condicao.nome !== 'armadilha_frente',
    ),
    ...rotinas.map((rotina): ItemPaleta => ({ categoria: 'chamar', rotinaId: rotina.id })),
  ]
}

function App() {
  const [abaAtiva, setAbaAtiva] = useState<AbaAtiva>('jogo')
  const [fases, setFases] = useState<FaseResumo[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erroApi, setErroApi] = useState<string | null>(null)
  const [faseAtual, setFaseAtual] = useState<Fase | null>(null)
  const [sementeAtual, setSementeAtual] = useState<number>(1)
  const [tentativaAberta, setTentativaAberta] = useState<Tentativa | null>(null)
  const [arvore, setArvore] = useState<NoPrograma[]>([])
  const [rotinas, setRotinas] = useState<Rotina[]>([])
  /** Folha aberta no programador: o id de uma rotina ou `null` para a principal. */
  const [folha, setFolha] = useState<string | null>(null)
  const [casasAtuais, setCasasAtuais] = useState<Casa[] | null>(null)
  const [erroTalento, setErroTalento] = useState<string | null>(null)
  const [alvo, setAlvo] = useState<Alvo>(ALVO_RAIZ)
  const [arrastando, setArrastando] = useState<Arrastando>(null)
  const [avisoEncaixe, setAvisoEncaixe] = useState<string | null>(null)
  const [personagem, setPersonagem] = useState<Personagem | null>(null)
  const [executando, setExecutando] = useState(false)
  const [refAtiva, setRefAtiva] = useState<string | null>(null)
  const [ultimoResultado, setUltimoResultado] = useState<Resultado | null>(null)
  const [fasesConcluidas, setFasesConcluidas] = useState<string[]>([])
  const [talento, setTalento] = useState<string | null>(null)

  const faseConcluida = faseAtual ? fasesConcluidas.includes(faseAtual.id) : false
  const mostrarOlhar = faseAtual ? faseMostraOlhar(faseAtual) : false
  const neblinaAtiva = tentativaAberta
    ? tentativaTemNeblina(tentativaAberta.faseId, tentativaAberta.temNeblina)
    : false
  const temSorteioNaFase = faseAtual ? faseTemSorteio(faseAtual.id) : false
  const portaoSorteado = tentativaAberta?.casas.find((c) => c.tipo === 'portao')
  const rotinaAberta = rotinas.find((rotina) => rotina.id === folha) ?? null
  const nosDaFolha = rotinaAberta ? rotinaAberta.corpo : arvore
  const folhas = [arvore, ...rotinas.map((rotina) => rotina.corpo)]
  const totalBlocos = folhas.reduce((total, nos) => total + contarBlocos(nos), 0)
  const vazias = folhas.reduce((total, nos) => total + perguntasVazias(nos), 0)
  const problemaRotinas = problemaNasRotinas(rotinas)
  const podeExecutar =
    Boolean(tentativaAberta) &&
    !executando &&
    arvore.length > 0 &&
    vazias === 0 &&
    problemaRotinas === null
  const paleta = faseAtual ? itensDaPaleta(faseAtual, rotinas, talento) : []
  const permiteSenao = faseAtual?.caixasLiberadas?.includes('senao') ?? false
  const deveEscolherTalento =
    fasesConcluidas.includes('fase-9') && talento === null && !executando && !carregando

  const abrirFaseDaApi = useCallback(async (faseId: string, limparBlocos: boolean = true) => {
    setCarregando(true)
    setErroApi(null)
    try {
      const faseCarregada = await buscarFaseNaApi(faseId)
      const novaTentativa = await abrirTentativaNaApi(faseCarregada, undefined, [])
      setFaseAtual(faseCarregada)
      setSementeAtual(novaTentativa.semente)
      setTentativaAberta(novaTentativa)
      setCasasAtuais(null)
      if (limparBlocos) {
        setArvore([])
        setRotinas([])
        setFolha(null)
        setAlvo(ALVO_RAIZ)
      }
      setUltimoResultado(null)
      setRefAtiva(null)
      setAvisoEncaixe(null)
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
      const primeira =
        lista.find((f) => fasePodeSerJogada(f, lista, progresso.fasesConcluidas)) ?? lista[0]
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

  async function abrirNovaTentativa(
    faseAlvo: Fase | null = faseAtual,
    novaSemente: number = sementeAtual,
    limparBlocos: boolean = false,
  ) {
    if (executando || !faseAlvo) return
    setErroApi(null)
    try {
      const blocosAtuais = limparBlocos ? [] : montarPrograma(arvore, rotinas)
      const novaTentativa = await abrirTentativaNaApi(faseAlvo, novaSemente, blocosAtuais)
      setFaseAtual(faseAlvo)
      setSementeAtual(novaTentativa.semente)
      setTentativaAberta(novaTentativa)
      setCasasAtuais(null)
      if (limparBlocos) {
        setArvore([])
        setRotinas([])
        setFolha(null)
        setAlvo(ALVO_RAIZ)
      }
      setUltimoResultado(null)
      setRefAtiva(null)
      setAvisoEncaixe(null)
      setPersonagem({
        ...novaTentativa.inicio,
        posicao: { ...novaTentativa.inicio.posicao },
        alforje: [...novaTentativa.inicio.alforje],
      })
    } catch (erro) {
      setErroApi(
        erro instanceof Error ? erro.message : 'Não foi possível abrir nova tentativa na API.',
      )
    }
  }

  function selecionarFase(faseId: string) {
    if (executando) return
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
    if (rotinaAberta) {
      setRotinas((atuais) =>
        atuais.map((r) => (r.id === rotinaAberta.id ? { ...r, corpo: f(r.corpo) } : r)),
      )
    } else {
      setArvore(f)
    }
    setAvisoEncaixe(null)
  }

  function abrirFolha(id: string | null) {
    if (executando) return
    setFolha(id)
    setAlvo(ALVO_RAIZ)
    setAvisoEncaixe(null)
  }

  function definirRotina() {
    if (executando) return
    let numero = rotinas.length + 1
    while (rotinas.some((r) => r.nome.trim() === `rotina ${numero}`)) numero += 1
    const nova: Rotina = { id: novoId('rotina'), nome: `rotina ${numero}`, corpo: [] }
    setRotinas((atuais) => [...atuais, nova])
    abrirFolha(nova.id)
  }

  function renomearRotina(id: string, nome: string) {
    setRotinas((atuais) => atuais.map((r) => (r.id === id ? { ...r, nome } : r)))
  }

  /** Remove a rotina e todos os blocos que a chamam. */
  function removerRotina(id: string) {
    if (executando) return
    setArvore((atual) => removerChamadas(atual, id))
    setRotinas((atuais) =>
      atuais
        .filter((r) => r.id !== id)
        .map((r) => ({ ...r, corpo: removerChamadas(r.corpo, id) })),
    )
    abrirFolha(null)
  }

  async function escolherTalento(escolhido: string) {
    setErroTalento(null)
    try {
      const progresso = await escolherTalentoNaApi(escolhido)
      setTalento(progresso.talento)
      // A tentativa aberta foi criada sem o talento; abre outra, com ele valendo.
      await abrirNovaTentativa()
    } catch (erro) {
      setErroTalento(erro instanceof Error ? erro.message : 'Não foi possível gravar o talento.')
    }
  }

  /** Encaixa um item da paleta num destino, respeitando pergunta × corpo. */
  function encaixarItem(item: ItemPaleta, destino: Destino) {
    if (item.categoria === 'caixa' && item.caixa === 'rotina') {
      definirRotina()
      return
    }
    if (!podeEncaixar(item.categoria, destino.encaixe)) {
      setAvisoEncaixe(
        item.categoria === 'condicao'
          ? 'Este bloco é uma pergunta. Coloque um "se" ou "enquanto" e encaixe a pergunta nele.'
          : 'Este espaço é para uma pergunta (bloco laranja). Clique em outro espaço para colocar ações.',
      )
      return
    }
    if (item.categoria === 'condicao' && destino.encaixe === 'pergunta') {
      alterarArvore((atual) => definirCondicao(atual, destino.perguntaId, item.condicao))
      // Um operador abre encaixes novos: o próximo vazio da mesma pergunta vira o alvo.
      const proximo = proximoEncaixeVazio(
        definirCondicao(nosDaFolha, destino.perguntaId, item.condicao),
        destino.perguntaId,
      )
      if (proximo) setAlvo({ encaixe: 'pergunta', perguntaId: proximo })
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
    retirarCondicao: (perguntaId) => {
      alterarArvore((atual) => definirCondicao(atual, perguntaId, null))
      setAlvo({ encaixe: 'pergunta', perguntaId })
    },
    trocarCondicao: (perguntaId, condicao) =>
      alterarArvore((atual) => definirCondicao(atual, perguntaId, condicao)),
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
    alterarArvore(() => [])
    setAlvo(ALVO_RAIZ)
    setAvisoEncaixe(null)
    setUltimoResultado(null)
    setRefAtiva(null)
    resetarPosicaoPersonagem()
  }

  function resetarPosicaoPersonagem() {
    if (!tentativaAberta) return
    setCasasAtuais(null)
    setPersonagem({
      ...tentativaAberta.inicio,
      posicao: { ...tentativaAberta.inicio.posicao },
      alforje: [...tentativaAberta.inicio.alforje],
    })
  }

  async function executarPlay() {
    if (!podeExecutar || !tentativaAberta || !faseAtual) return

    setExecutando(true)
    setErroApi(null)
    setUltimoResultado(null)
    setRefAtiva(null)
    resetarPosicaoPersonagem()

    try {
      // A árvore enviada preserva o aninhamento de se / enquanto / repetir.
      const resultado = await executarTentativaNaApi(
        tentativaAberta,
        montarPrograma(arvore, rotinas),
      )

      // Pausa inicial para o jogador ver o personagem na casa P antes do passo 1
      await new Promise((resolve) => setTimeout(resolve, 260))

      let casas = tentativaAberta.casas
      let antes = tentativaAberta.inicio
      for (const ev of resultado.eventos) {
        const local = ev.caminho ? localizarCaminho(arvore, rotinas, ev.caminho) : null
        setRefAtiva(local?.id ?? null)
        // Mostra a folha do bloco que está executando.
        if (local) setFolha(local.folha)
        casas = casasDepoisDoEvento({ ...tentativaAberta, casas }, antes, ev, talento)
        antes = ev.personagem
        setCasasAtuais(casas)
        setPersonagem({
          ...ev.personagem,
          posicao: { ...ev.personagem.posicao },
          alforje: [...ev.personagem.alforje],
        })
        await new Promise((resolve) => 
          setTimeout(
            resolve,
            (ev.tipo ?? 'acao') === 'acao' ? PASSO_ANIMACAO_MS : DECISAO_ANIMACAO_MS,
          ),
        )
      }

      if (resultado.veredito !== 'vitoria' && resultado.veredito !== 'sem_vitoria') {
        setCasasAtuais(null)
      }
      setAlvo(ALVO_RAIZ)
      // Na falha, o motor devolve o personagem ao início e preserva o programa
      setPersonagem({
        ...resultado.personagem,
        posicao: { ...resultado.personagem.posicao },
        alforje: [...resultado.personagem.alforje],
      })
      setRefAtiva(null)
      setUltimoResultado(resultado)

      if (resultado.veredito === 'vitoria') {
        try {
          const progressoAtualizado = await buscarProgressoDoJogador(JOGADOR_LOCAL_ID)
          setFasesConcluidas(progressoAtualizado.fasesConcluidas)
          setTalento(progressoAtualizado.talento)
        } catch {
          setFasesConcluidas((atual) =>
            atual.includes(faseAtual.id) ? atual : [...atual, faseAtual.id],
          )
        }
      }
    } catch (erro) {
      setRefAtiva(null)
      resetarPosicaoPersonagem()
      setErroApi(
        erro instanceof Error
          ? erro.message
          : 'Não foi possível executar o programa: a API não respondeu.',
      )
    } finally {
      setExecutando(false)
    }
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
    ? mensagemVeredito(ultimoResultado.veredito, parouNoMarcoX, faseAtual ?? undefined, ultimoResultado.aviso)
    : null

  return (
    <div className="coddy-shell">
      {/* Barra superior estilo Coddy.tech */}
      <header className="coddy-topbar">
        <div className="topbar-left">
          <div className="brand-badge" aria-hidden="true">
            <span>{'</>'}</span>
          </div>
          <div className="brand-copy">
            <span className="brand-title">ALMANAK</span>
            <span className="brand-subtitle">Aprenda a programar com blocos</span>
          </div>

          <nav className="topbar-nav" aria-label="Navegação principal">
            <button
              type="button"
              className={`nav-pill ${abaAtiva === 'jogo' ? 'active' : ''}`}
              onClick={() => setAbaAtiva('jogo')}
            >
              {faseAtual ? `Fase ${faseAtual.ordem}: ${faseAtual.nome}` : 'Jogo'}
            </button>
            <button
              type="button"
              className={`nav-pill ${abaAtiva === 'trilha' ? 'active' : ''}`}
              onClick={() => setAbaAtiva('trilha')}
            >
              Fases
            </button>
          </nav>
        </div>

        <div className="topbar-center">
          <div className="level-stepper" aria-label="Progresso de fases">
            {fases.map((fase) => {
              const concluida = fasesConcluidas.includes(fase.id)
              const jogavel = fasePodeSerJogada(fase, fases, fasesConcluidas)
              const atual = fase.id === faseAtual?.id
              return (
                <button
                  key={fase.id}
                  type="button"
                  disabled={!jogavel}
                  className={`step-dot ${atual ? 'current' : ''} ${concluida ? 'done' : ''} ${
                    !jogavel ? 'locked' : ''
                  }`}
                  onClick={() => selecionarFase(fase.id)}
                  title={`Fase ${fase.ordem}: ${fase.nome} (${fase.conceito})`}
                >
                  {concluida ? '✓' : fase.ordem}
                </button>
              )
            })}
          </div>
        </div>

        <div className="topbar-right">
          <div className="hud-stat" title="Atributo variável: Vida do personagem">
            <span className="stat-icon heart">♥</span>
            <span className="stat-label">Vida</span>
            <strong className="stat-value">{personagem?.vida ?? '—'}</strong>
          </div>
          <div className="hud-stat" title="Atributo variável: Poder de ataque">
            <span className="stat-icon sword">⚔</span>
            <span className="stat-label">Ataque</span>
            <strong className="stat-value">{personagem?.ataque ?? '—'}</strong>
          </div>
          <div className="hud-stat" title="Constante permanente (Fase 11)">
            <span className="stat-icon medal">★</span>
            <span className="stat-label">Talento</span>
            <strong className="stat-value">{talento ? nomeDoTalento(talento) : '—'}</strong>
          </div>
        </div>
      </header>

      {deveEscolherTalento && <EscolhaTalento erro={erroTalento} aoEscolher={escolherTalento} />}

      {erroApi && (
        <div className="api-error-banner" role="alert">
          <div>
            <strong>Falha ao comunicar com a API</strong>
            <p>{erroApi}</p>
          </div>
          <button
            type="button"
            className="btn-retry"
            onClick={() => {
              if (faseAtual) {
                void abrirFaseDaApi(faseAtual.id, false)
              } else {
                void carregarCatalogoInicial()
              }
            }}
          >
            Tentar novamente
          </button>
        </div>
      )}

      {abaAtiva === 'trilha' ? (
        <main className="roadmap-container">
          <div className="roadmap-header">
            <div>
              <span className="badge-concept">12 fases</span>
              <h1>Escolha uma fase</h1>
              <p>
                Cada fase traz um desafio e um bloco novo. Vença uma para abrir a próxima.
              </p>
            </div>
            <button type="button" className="btn-primary-play" onClick={() => setAbaAtiva('jogo')}>
              {faseAtual ? `Voltar para a Fase ${faseAtual.ordem} ▶` : 'Voltar ao jogo ▶'}
            </button>
          </div>

          {carregando && fases.length === 0 ? (
            <div className="api-state-card">Carregando catálogo de fases da API...</div>
          ) : fases.length === 0 ? (
            <div className="api-state-card">
              Nenhuma fase disponível no momento. A tela não usa dados locais quando a API falha.
            </div>
          ) : (
            <div className="roadmap-grid">
              {fases.map((item) => {
                const concluida = fasesConcluidas.includes(item.id)
                const jogavel = fasePodeSerJogada(item, fases, fasesConcluidas)
                return (
                  <article
                    key={item.id}
                    className={`roadmap-card ${jogavel ? 'unlocked' : 'locked'} ${
                      concluida ? 'completed' : ''
                    }`}
                  >
                    <div className="roadmap-card-top">
                      <span className="phase-number">FASE {item.ordem}</span>
                      <span className="concept-chip">{item.conceito}</span>
                    </div>
                    <h2>{item.nome}</h2>
                    <p>{item.descricao}</p>
                    <div className="roadmap-card-footer">
                      {concluida ? (
                        <>
                          <span className="status-tag done">✓ Concluída</span>
                          <button
                            type="button"
                            className="btn-card-open"
                            onClick={() => selecionarFase(item.id)}
                          >
                            Reabrir fase →
                          </button>
                        </>
                      ) : jogavel ? (
                        <button
                          type="button"
                          className="btn-card-open"
                          onClick={() => selecionarFase(item.id)}
                        >
                          Jogar agora →
                        </button>
                      ) : (
                        <span className="status-tag locked">🔒 Conclua a fase {item.ordem - 1}</span>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </main>
      ) : !faseAtual || !tentativaAberta || !personagem ? (
        <main className="roadmap-container">
          <div className="api-state-card">
            {carregando ? (
              'Carregando fase e tentativa da API...'
            ) : (
              <>
                <p>
                  Não foi possível abrir a fase na API. A interface não reconstitui a fase com
                  dados locais.
                </p>
                <button
                  type="button"
                  className="btn-primary-play"
                  onClick={() => void carregarCatalogoInicial()}
                >
                  Recarregar da API
                </button>
              </>
            )}
          </div>
        </main>
      ) : (
        /* Workspace principal de 3 colunas inspirado no Coddy + HUD Fase Inicial do Almanak */
        <main className="hud-workspace">
          {/* COLUNA 1: Programador de ações (árvore com caixas aninhadas) */}
          <section className="panel programmer-panel" aria-label="Programador de ações">
            <header className="panel-header">
              <div className="panel-title-group">
                <span className="panel-dot cyan" />
                <h2>Programador de ações</h2>
              </div>
              <div className="panel-meta">
                <span className="step-counter" title="Blocos na folha • limite de passos na execução">
                  {totalBlocos} blocos • {tentativaAberta.limiteDePassos} passos
                </span>
                <button
                  type="button"
                  className="btn-clear"
                  onClick={limparProgramador}
                  disabled={executando || nosDaFolha.length === 0}
                  title="Limpar todos os blocos da folha"
                >
                  Limpar
                </button>
              </div>
            </header>

            {faseAtual.ordem >= 9 && (
              <PainelPersonagem
                personagem={personagem}
                talento={talento}
              />
            )}

            {rotinas.length > 0 && (
              <div className="folhas" role="group" aria-label="Folhas do programador">
                <button
                  type="button"
                  className={`folha-aba ${rotinaAberta ? '' : 'ativa'}`}
                  aria-pressed={!rotinaAberta}
                  disabled={executando}
                  onClick={() => abrirFolha(null)}
                >
                  Folha principal
                </button>
                {rotinas.map((rotina) => (
                  <button
                    key={rotina.id}
                    type="button"
                    className={`folha-aba ${rotina.id === folha ? 'ativa' : ''}`}
                    aria-pressed={rotina.id === folha}
                    disabled={executando}
                    onClick={() => abrirFolha(rotina.id)}
                  >
                    ƒ {rotina.nome || '(sem nome)'}
                  </button>
                ))}
              </div>
            )}
            {rotinaAberta && (
              <div className="folha-rotina">
                <label>
                  rotina{' '}
                  <input
                    value={rotinaAberta.nome}
                    maxLength={30}
                    disabled={executando}
                    aria-label="Nome da rotina"
                    onChange={(e) => renomearRotina(rotinaAberta.id, e.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className="btn-clear"
                  disabled={executando}
                  onClick={() => removerRotina(rotinaAberta.id)}
                >
                  Excluir rotina
                </button>
              </div>
            )}

            <div className="programmer-sheet">
              <Programador
                key={folha ?? 'principal'}
                nos={nosDaFolha}
                rotinas={rotinas}
                permiteSenao={permiteSenao}
                valores={faseAtual.valoresLiberados ?? []}
                acoes={acoesProgramador}
                desabilitado={executando}
                refAtiva={refAtiva}
                alvo={alvo}
                arrastando={arrastando}
              />
            </div>

            <footer className="panel-footer">
              {avisoEncaixe ? (
                <span className="footer-note aviso-encaixe" role="alert">
                  ⚠ {avisoEncaixe}
                </span>
              ) : (
                <span className="footer-note">
                  {alvo.encaixe === 'pergunta'
                    ? '❓ Agora clique em uma pergunta (bloco laranja).'
                    : '👆 Clique em um bloco para adicionar.'}
                </span>
              )}
            </footer>
          </section>

          {/* COLUNA 2 (Centro): Briefing + Mapa + Botão Play */}
          <section className="panel center-stage" aria-label="Mapa e Execução">
            {/* Card de Missão / Briefing estilo Coddy */}
            <div className="mission-card">
              <div className="mission-header">
                <div className="mission-badges">
                  <span className="badge-phase">
                    FASE {faseAtual.ordem} — {faseAtual.nome.toUpperCase()}
                  </span>
                  <span className="badge-concept">Você vai aprender: {faseAtual.conceito}</span>
                  {neblinaAtiva && <span className="badge-fog">☁ Neblina</span>}
                </div>
                {faseConcluida && <span className="badge-solved">✓ Fase vencida</span>}
              </div>
              <p className="mission-description">{faseAtual.enunciado}</p>
              {faseAtual.dicaTutorial.trim().length > 0 && (
                <div className="mission-tip">
                  <strong>💡 Dica:</strong> {faseAtual.dicaTutorial}
                </div>
              )}
            </div>

            {/* Palco do Mapa */}
            <div className="map-viewport">
              <div className="map-header-bar">
                <div className="map-header-left">
                  <span className="map-title">Mapa</span>
                  <span className="map-seed-badge" title="Número do sorteio">
                    Sorteio nº {tentativaAberta.semente}
                  </span>
                  {portaoSorteado && (
                    <span className="map-seed-badge">
                      Portão {portaoSorteado.aberto ? 'aberto' : 'fechado'} 
                    </span>
                  )}
                  {temSorteioNaFase && (
                    <button
                      type="button"
                      className="btn-reroll-seed"
                      disabled={executando}
                      onClick={() => void abrirNovaTentativa(faseAtual, sementeAtual + 1, false)}
                      title="Abrir nova tentativa no servidor com novo sorteio"
                    >
                      🎲 Novo sorteio
                    </button>
                  )}
                </div>
                <span className="map-coords">
                  {mostrarOlhar && (
                    <>
                      Olhando para: <strong>{personagem.olhar}</strong>
                    </>
                  )}
                </span>
              </div>

              <TabuleiroMapa
                tentativa={{
                  ...tentativaAberta,
                  casas: casasVisiveis(casasAtuais ?? tentativaAberta.casas, talento),
                }}
                personagem={personagem}
                executando={executando}
                mostrarOlhar={mostrarOlhar}
                neblinaAtiva={neblinaAtiva}
              />

              {/* Área de Controle Principal: Botão Play circular + Status */}
              <div className="play-control-bar">
                <button
                  type="button"
                  className={`play-circle-btn ${executando ? 'running' : ''}`}
                  onClick={executarPlay}
                  disabled={!podeExecutar}
                  aria-label="Botão Play: Iniciar a execução da sequência montada"
                >
                  <span className="play-triangle" aria-hidden="true">
                    {executando ? '•••' : '▶'}
                  </span>
                </button>
                <div className="play-caption">
                  <strong>{executando ? 'Executando...' : 'Play'}</strong>
                  <span>
                    {arvore.length === 0
                      ? 'Adicione um bloco para começar.'
                      : vazias > 0
                        ? 'Falta encaixar uma pergunta no seu programa.'
                        : problemaRotinas ??
                          'Clique para ver seu programa funcionar.'}
                  </span>
                </div>
              </div>
            </div>

            {/* Banner de Veredito após o Play */}
            {feedback && (
              <div className={`verdict-banner tone-${feedback.tom}`} role="status">
                <div className="verdict-content">
                  <strong>{feedback.titulo}</strong>
                  <p>{feedback.detalhe}</p>
                </div>
                <button
                  type="button"
                  className="btn-retry"
                  onClick={() => {
                    setUltimoResultado(null)
                    resetarPosicaoPersonagem()
                  }}
                >
                  {ultimoResultado?.veredito === 'vitoria' ? 'Jogar novamente' : 'Tentar de novo'}
                </button>
              </div>
            )}
          </section>

          {/* COLUNA 3: Blocos de ação */}
          <aside className="panel palette-panel" aria-label="Blocos de ação">
            <header className="panel-header">
              <div className="panel-title-group">
                <span className="panel-dot purple" />
                <h2>Blocos de ação</h2>
              </div>
              <span className="unlimited-badge">∞ à vontade</span>
            </header>

            <p className="palette-instructions">
              Clique em um bloco ou arraste para o <strong>Programador de ações</strong>.
            </p>

            <div className="palette-list">
              {(['acao', 'caixa', 'chamar', 'condicao'] as const).map((categoria) => {
                const itens = paleta.filter((item) => item.categoria === categoria)
                if (itens.length === 0) return null
                const titulo =
                  categoria === 'acao'
                    ? 'Ações'
                    : categoria === 'caixa'
                      ? 'Decisões e repetições'
                      : categoria === 'chamar'
                        ? 'Suas rotinas'
                        : 'Perguntas (vão dentro de "se" ou "enquanto")'
                return (
                  <div className="palette-grupo" key={categoria}>
                    <h3 className="palette-grupo-titulo">{titulo}</h3>
                    {itens.map((item) => {
                      const chave =
                        item.categoria === 'acao'
                          ? JSON.stringify(item.bloco)
                          : item.categoria === 'caixa'
                            ? item.caixa
                            : item.categoria === 'chamar'
                              ? item.rotinaId
                              : chaveCondicao(item.condicao)
                      const icone =
                        item.categoria === 'acao'
                          ? iconeBloco(item.bloco)
                          : item.categoria === 'caixa'
                            ? item.caixa === 'se' || item.caixa === 'senao'
                              ? '⑂'
                              : item.caixa === 'rotina'
                                ? 'ƒ'
                                : '⟳'
                            : item.categoria === 'chamar'
                              ? 'ƒ'
                              : '?'
                      const rotulo =
                        item.categoria === 'acao'
                          ? rotuloBloco(item.bloco)
                          : item.categoria === 'caixa'
                            ? rotuloCaixa(item.caixa)
                            : item.categoria === 'chamar'
                              ? `Chamar ${rotinas.find((r) => r.id === item.rotinaId)?.nome ?? ''}`
                              : item.condicao.tipo === 'comparacao'
                                ? `… ${item.condicao.operador} …`
                                : rotuloCondicao(item.condicao)
                      const meta =
                        item.categoria === 'acao'
                          ? 'Gasta 1 passo'
                          : item.categoria === 'caixa'
                            ? item.caixa === 'rotina'
                              ? 'Crie seu próprio bloco'
                              : 'Guarda outros blocos dentro'
                            : item.categoria === 'chamar'
                              ? 'Faz tudo que está na rotina'
                              : item.condicao.tipo === 'comparacao'
                                ? 'Compara dois números'
                                : item.condicao.tipo === 'sensor' || item.condicao.tipo === 'alforje_contem'
                                  ? 'Responde sim ou não'
                                  : 'Muda ou junta perguntas'
                      return (
                        <div
                          key={chave}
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
                          className={`palette-block categoria-${item.categoria} ${
                            executando ? 'disabled' : ''
                          }`}
                        >
                          <span className="palette-block-arrow" aria-hidden="true">
                            {icone}
                          </span>
                          <div className="palette-block-info">
                            <span className="palette-block-title">{rotulo}</span>
                            <span className="palette-block-meta">{meta}</span>
                          </div>
                          <span className="palette-block-add" title="Adicionar ao programador">
                            +
                          </span>
                        </div>
                      )
                    })}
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
