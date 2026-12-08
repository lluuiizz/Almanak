import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  FOLHA_PRINCIPAL,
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
import { LISTA_RAIZ, criarNo, inserirNo, paraArvore, type NoPrograma } from './programa'

const avancar = () => criarNo({ categoria: 'acao', bloco: { tipo: 'avancar' } })
const chamar = (nome: string) => criarNo({ categoria: 'acao', bloco: { tipo: 'chamar', nome } })

function colocar(folhas: Folhas, folha: string, no: NoPrograma): Folhas {
  return alterarFolha(folhas, folha, (nos) => inserirNo(nos, LISTA_RAIZ, nos.length, no))
}

describe('folhas do programador', () => {
  it('começa só com a folha principal, vazia', () => {
    const folhas = folhasVazias()

    assert.deepEqual(folhas.principal, [])
    assert.deepEqual(folhas.rotinas, [])
    assert.deepEqual(nosDaFolha(folhas, FOLHA_PRINCIPAL), [])
  })

  it('cria uma rotina com nome numa folha própria e devolve o id dela', () => {
    const { folhas, id } = criarRotina(folhasVazias(), '  contornar ')

    assert.equal(folhas.rotinas.length, 1)
    assert.equal(folhas.rotinas[0].id, id)
    assert.equal(folhas.rotinas[0].nome, 'contornar')
    assert.deepEqual(nosDaFolha(folhas, id), [])
  })

  it('recusa nome vazio, repetido ou longo demais', () => {
    const { folhas } = criarRotina(folhasVazias(), 'contornar')

    assert.equal(problemaNoNomeDaRotina(folhas, '   '), 'Dê um nome para a rotina.')
    assert.equal(problemaNoNomeDaRotina(folhas, 'Contornar'), 'Já existe uma rotina com esse nome.')
    assert.equal(problemaNoNomeDaRotina(folhas, 'x'.repeat(41)), 'Use um nome com até 40 letras.')
    assert.equal(problemaNoNomeDaRotina(folhas, 'subir'), null)
    assert.throws(() => criarRotina(folhas, 'contornar'))
  })

  it('edita só a folha escolhida', () => {
    const { folhas: comRotina, id } = criarRotina(folhasVazias(), 'contornar')
    const passo = avancar()
    const folhas = colocar(comRotina, id, passo)

    assert.deepEqual(nosDaFolha(folhas, id), [passo])
    assert.deepEqual(folhas.principal, [])
  })

  it('lista os nomes das rotinas para a paleta oferecer chamar', () => {
    const um = criarRotina(folhasVazias(), 'contornar').folhas
    const dois = criarRotina(um, 'subir').folhas

    assert.deepEqual(nomesDasRotinasDasFolhas(dois), ['contornar', 'subir'])
  })

  it('monta o programa com as rotinas antes da folha principal, e a chamada é um bloco só', () => {
    const { folhas: comRotina, id } = criarRotina(folhasVazias(), 'contornar')
    const folhas = colocar(colocar(colocar(comRotina, id, avancar()), id, avancar()), FOLHA_PRINCIPAL, chamar('contornar'))

    const arvore = paraArvore(montarPrograma(folhas))

    assert.deepEqual(
      arvore.map((instrucao) => instrucao.tipo),
      ['rotina', 'chamar'],
    )
    assert.equal(folhas.principal.length, 1)
  })

  it('editar o corpo da rotina muda o que todas as chamadas executam', () => {
    const { folhas: comRotina, id } = criarRotina(folhasVazias(), 'contornar')
    const comChamadas = colocar(colocar(comRotina, FOLHA_PRINCIPAL, chamar('contornar')), FOLHA_PRINCIPAL, chamar('contornar'))
    const antes = montarPrograma(colocar(comChamadas, id, avancar()))
    const depois = montarPrograma(colocar(colocar(comChamadas, id, avancar()), id, avancar()))

    const corpo = (programa: NoPrograma[]) => (programa[0].tipo === 'rotina' ? programa[0].corpo.length : -1)
    assert.equal(corpo(antes), 1)
    assert.equal(corpo(depois), 2)
    assert.equal(antes.length, 3)
    assert.equal(depois.length, 3)
  })

  it('remove a rotina e as chamadas a ela em todas as folhas', () => {
    const um = criarRotina(folhasVazias(), 'contornar')
    const dois = criarRotina(um.folhas, 'subir')
    let folhas = colocar(dois.folhas, FOLHA_PRINCIPAL, chamar('contornar'))
    folhas = colocar(folhas, FOLHA_PRINCIPAL, avancar())
    folhas = colocar(folhas, dois.id, chamar('contornar'))

    const semContornar = removerRotina(folhas, um.id)

    assert.deepEqual(nomesDasRotinasDasFolhas(semContornar), ['subir'])
    assert.equal(semContornar.principal.length, 1)
    assert.equal(semContornar.principal[0].tipo, 'acao')
    assert.deepEqual(nosDaFolha(semContornar, dois.id), [])
  })

  it('acha a folha de um bloco para mostrar a rotina durante a execução', () => {
    const { folhas: comRotina, id } = criarRotina(folhasVazias(), 'contornar')
    const dentro = avancar()
    const fora = chamar('contornar')
    const folhas = colocar(colocar(comRotina, id, dentro), FOLHA_PRINCIPAL, fora)

    assert.equal(folhaDoNo(folhas, dentro.id), id)
    assert.equal(folhaDoNo(folhas, fora.id), FOLHA_PRINCIPAL)
    assert.equal(folhaDoNo(folhas, 'inexistente'), null)
  })
})
