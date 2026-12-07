import { fileURLToPath } from 'node:url'

/*
 * API de desenvolvimento (`npm run dev:mock`), sem banco e sem Docker.
 * O catálogo e o motor são os do backend, carregados de `src/backend`; aqui
 * ficam só os textos das fases e o progresso em memória.
 */

const BACKEND = fileURLToPath(new URL('../backend/src', import.meta.url))

const TEXTOS = [
  {
    nome: 'Tutorial',
    conceito: 'Sequência',
    descricao: 'Um e dois passos até o destino.',
    enunciado:
      'Leve o personagem até o Destino. Clique nos blocos para montar o caminho e aperte Play.',
    dica: 'O Destino está a dois passos para a direita.',
  },
  {
    nome: 'A curva',
    conceito: 'Ordem',
    descricao: 'A sequência fica longa e a ordem passa a importar.',
    enunciado:
      'O caminho faz uma curva. A ordem dos movimentos importa: descer cedo demais encosta o personagem na parede.',
    dica: 'Siga à direita até o canto e só depois desça até o Destino.',
  },
  {
    nome: 'O muro',
    conceito: 'se e sensor',
    descricao: 'A reta está fechada; é preciso perguntar antes de andar.',
    enunciado:
      'Um muro fecha a reta e o destino está no desvio de baixo. Agora o personagem olha para onde andou.',
    dica: 'Ande dois passos e use o se com o sensor: existe parede à frente? Dentro dele, contorne por baixo.',
  },
  {
    nome: 'O portão',
    conceito: 'senão',
    descricao: 'A mesma fase tem duas configurações.',
    enunciado:
      'O portão às vezes está fechado e às vezes aberto, por sorteio. Monte um programa que funcione nos dois casos.',
    dica: 'Se existe parede à frente, contorne por baixo; senão, atravesse o portão.',
  },
  {
    nome: 'O corredor cego',
    conceito: 'enquanto',
    descricao: 'O tamanho muda; o laço relê "existe parede à frente?".',
    enunciado:
      'Neblina! Você só vê as casas vizinhas, e o tamanho do corredor muda. No fim há uma parede, e o destino fica à direita dela.',
    dica: 'Contar passos não funciona. Enquanto não existe parede à frente, avance.',
  },
  {
    nome: 'A patrulha',
    conceito: 'se dentro de enquanto',
    descricao: 'O guarda aparece num ponto sorteado.',
    enunciado:
      'Um guarda está no corredor, cada vez em um lugar. Ataque antes de avançar contra ele.',
    dica: 'Repita enquanto não chegou ao destino. A cada volta, pergunte: há inimigo à frente?',
  },
  {
    nome: 'A escada',
    conceito: 'repetir N vezes',
    descricao: 'O motivo se repete um número visível de vezes.',
    enunciado:
      'A escada repete três vezes o mesmo motivo: dois passos à direita e um para cima.',
    dica: 'Conte os degraus no mapa: esse é o número de voltas. Cuidado: mover-se para cima muda o olhar.',
  },
  {
    nome: 'Três alcovas',
    conceito: 'Rotina',
    descricao: 'A mesma sequência ganha um nome e é chamada.',
    enunciado:
      'Três paredes iguais estão no caminho. Crie uma rotina que dá a volta em uma delas e use três vezes.',
    dica: 'Na rotina, contorne um bloco por cima e termine olhando para a frente. Depois, chame-a dentro de um repetir.',
  },
  {
    nome: 'A porta lacrada',
    conceito: 'Variável, comparação',
    descricao: 'Vida e ataque mudam, e a porta lê o valor.',
    enunciado:
      'A porta só abre com ataque 3 ou mais. A espada do baú dá +2 de ataque. Cuidado: espinhos tiram 2 de vida.',
    dica: 'Compare: ataque >= resistência da porta? Se ainda não dá, busque a espada antes de golpear.',
  },
  {
    nome: 'O alforje',
    conceito: 'Array',
    descricao: 'A chave ocupa uma posição sorteada na bolsa.',
    enunciado:
      'Seu alforje (bolsa) tem quatro espaços. Um dos baús tem a chave da porta, cada vez em um lugar.',
    dica: 'Repita até o destino: se algum item do alforje é chave, use a chave e avance; senão, avance e pegue.',
  },
  {
    nome: 'O talento',
    conceito: 'Constante',
    descricao: 'Um atributo permanente entra na conta e não se reatribui.',
    enunciado:
      'Use seu talento: ele nunca muda. Em cima há uma armadilha escondida; embaixo, um guardião de força 2.',
    dica: 'Olhar atento desvia da armadilha por cima. Pulso firme derruba o guardião de um golpe por baixo.',
  },
  {
    nome: 'A encruzilhada',
    conceito: 'e, ou',
    descricao: 'A decisão depende de mais de um booleano ao mesmo tempo.',
    enunciado:
      'O portão pode estar aberto ou fechado, e há um guarda. Uma pergunta só não basta: junte perguntas com "e" e "ou".',
    dica: 'Vire à esquerda e avance quando houver parede à frente e passagem à esquerda; recue quando houver inimigo à frente ou vida <= 2; no resto, avance.',
  },
]

const TALENTOS = ['pulso_firme', 'olhar_atento']
const JOGADOR_PADRAO = '00000000-0000-0000-0000-000000000001'

function lerCorpoJson(req) {
  return new Promise((resolve) => {
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => {
      try {
        const texto = Buffer.concat(chunks).toString('utf-8')
        resolve(texto ? JSON.parse(texto) : {})
      } catch {
        resolve({})
      }
    })
  })
}

function enviarJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(payload))
}

function fichaDaFase(fase) {
  const ordem = Number(fase.id.replace('fase-', ''))
  return { ...fase, ordem, ...TEXTOS[ordem - 1], temNeblina: Boolean(fase.temNeblina) }
}

export function mockApiPlugin() {
  const progressoPorJogador = new Map()
  const tentativasPorId = new Map()
  let seqTentativa = 0

  function obterProgresso(jogadorId) {
    let prog = progressoPorJogador.get(jogadorId)
    if (!prog) {
      prog = { fasesConcluidas: [], talento: null }
      progressoPorJogador.set(jogadorId, prog)
    }
    return prog
  }

  return {
    name: 'almanak-mock-api',
    configureServer(server) {
      const carregar = (modulo) => server.ssrLoadModule(`${BACKEND}/${modulo}.ts`)

      server.middlewares.use('/__mock_api', async (req, res, next) => {
        const metodo = req.method ?? 'GET'
        const caminho = (req.url ?? '/').split('?')[0]

        if (metodo === 'GET' && caminho === '/fases') {
          const { montarCatalogo } = await carregar('catalogo')
          enviarJson(res, 200, { fases: montarCatalogo(1).map(fichaDaFase) })
          return
        }

        const matchFase = caminho.match(/^\/fases\/([^/]+)(\/tentativas)?$/)
        if (matchFase) {
          const abrir = metodo === 'POST' && Boolean(matchFase[2])
          if (!abrir && (metodo !== 'GET' || matchFase[2])) return next()

          const body = abrir ? await lerCorpoJson(req) : {}
          const sorteada = 1 + Math.floor(Math.random() * 1000)
          const semente = Number.isInteger(body.semente) ? body.semente : abrir ? sorteada : 1
          const { faseDoCatalogo } = await carregar('catalogo')
          const fase = faseDoCatalogo(decodeURIComponent(matchFase[1]), semente)
          if (!fase) {
            enviarJson(res, 404, { erro: 'nao_encontrado', mensagem: 'fase não encontrada' })
            return
          }
          if (!abrir) {
            enviarJson(res, 200, fichaDaFase(fase))
            return
          }

          seqTentativa += 1
          const id = `mock-tentativa-${seqTentativa}`
          const jogadorId = typeof body.jogadorId === 'string' ? body.jogadorId : JOGADOR_PADRAO
          tentativasPorId.set(id, { fase, semente, jogadorId })
          enviarJson(res, 201, {
            id,
            semente,
            faseId: fase.id,
            estadoInicial: {
              largura: fase.largura,
              altura: fase.altura,
              casas: fase.casas,
              personagem: fase.inicio,
              limiteDePassos: fase.limiteDePassos,
              temNeblina: Boolean(fase.temNeblina),
            },
          })
          return
        }

        const matchExecucao = caminho.match(/^\/tentativas\/([^/]+)\/execucoes$/)
        if (metodo === 'POST' && matchExecucao) {
          const tentativa = tentativasPorId.get(decodeURIComponent(matchExecucao[1]))
          if (!tentativa) {
            enviarJson(res, 404, { erro: 'nao_encontrado', mensagem: 'tentativa não encontrada' })
            return
          }
          const { programa } = await lerCorpoJson(req)
          const { validarPrograma } = await carregar('arvore')
          const { abrirTentativa } = await carregar('fase1')
          const { executar } = await carregar('motor')
          const { fase, semente, jogadorId } = tentativa
          const prog = obterProgresso(jogadorId)
          try {
            const resultado = executar(
              abrirTentativa(fase, validarPrograma(programa), semente, prog.talento),
            )
            if (resultado.veredito === 'vitoria' && !prog.fasesConcluidas.includes(fase.id)) {
              prog.fasesConcluidas.push(fase.id)
            }
            enviarJson(res, 201, resultado)
          } catch (erro) {
            // ProgramaInvalido e BlocoNaoLiberado trazem `codigo`; o resto é defeito.
            const status = erro?.codigo ? 422 : 500
            enviarJson(res, status, { erro: erro?.codigo ?? 'erro_interno', mensagem: erro?.message })
          }
          return
        }

        const matchProgresso = caminho.match(/^\/jogadores\/([^/]+)\/progresso$/)
        if (metodo === 'GET' && matchProgresso) {
          const jogadorId = decodeURIComponent(matchProgresso[1])
          enviarJson(res, 200, obterProgresso(jogadorId))
          return
        }

        const matchTalento = caminho.match(/^\/jogadores\/([^/]+)\/talento$/)
        if (metodo === 'POST' && matchTalento) {
          const prog = obterProgresso(decodeURIComponent(matchTalento[1]))
          const { talento } = await lerCorpoJson(req)
          if (!TALENTOS.includes(talento)) {
            enviarJson(res, 422, { erro: 'talento_invalido' })
          } else if (prog.talento) {
            enviarJson(res, 409, { erro: 'talento_ja_escolhido' })
          } else {
            prog.talento = talento
            enviarJson(res, 200, prog)
          }
          return
        }

        next()
      })
    },
  }
}
