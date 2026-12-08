import { encontrarNo, novoId, type NoPrograma, type NoRotina } from './programa'

export const FOLHA_PRINCIPAL = 'principal'
export const NOME_DE_ROTINA_MAX = 40

export interface Folhas {
  principal: NoPrograma[]
  rotinas: NoRotina[]
}

export function folhasVazias(): Folhas {
  return { principal: [], rotinas: [] }
}

export function problemaNoNomeDaRotina(folhas: Folhas, nome: string): string | null {
  const limpo = nome.trim()
  if (limpo.length === 0) return 'Dê um nome para a rotina.'
  if (limpo.length > NOME_DE_ROTINA_MAX) return `Use um nome com até ${NOME_DE_ROTINA_MAX} letras.`
  const repetido = folhas.rotinas.some((rotina) => rotina.nome.toLocaleLowerCase('pt-BR') === limpo.toLocaleLowerCase('pt-BR'))
  if (repetido) return 'Já existe uma rotina com esse nome.'
  return null
}

export function criarRotina(folhas: Folhas, nome: string): { folhas: Folhas; id: string } {
  const problema = problemaNoNomeDaRotina(folhas, nome)
  if (problema) throw new Error(problema)
  const rotina: NoRotina = { id: novoId('rotina'), tipo: 'rotina', nome: nome.trim(), corpo: [] }
  return { folhas: { ...folhas, rotinas: [...folhas.rotinas, rotina] }, id: rotina.id }
}

export function nosDaFolha(folhas: Folhas, folha: string): NoPrograma[] {
  if (folha === FOLHA_PRINCIPAL) return folhas.principal
  return folhas.rotinas.find((rotina) => rotina.id === folha)?.corpo ?? []
}

export function alterarFolha(folhas: Folhas, folha: string, f: (nos: NoPrograma[]) => NoPrograma[]): Folhas {
  if (folha === FOLHA_PRINCIPAL) return { ...folhas, principal: f(folhas.principal) }
  return {
    ...folhas,
    rotinas: folhas.rotinas.map((rotina) => (rotina.id === folha ? { ...rotina, corpo: f(rotina.corpo) } : rotina)),
  }
}

export function nomesDasRotinasDasFolhas(folhas: Folhas): string[] {
  return folhas.rotinas.map((rotina) => rotina.nome)
}

export function montarPrograma(folhas: Folhas): NoPrograma[] {
  return [...folhas.rotinas, ...folhas.principal]
}

export function removerRotina(folhas: Folhas, id: string): Folhas {
  const removida = folhas.rotinas.find((rotina) => rotina.id === id)
  if (!removida) return folhas
  const restantes = folhas.rotinas.filter((rotina) => rotina.id !== id)
  return {
    principal: semChamadas(folhas.principal, removida.nome),
    rotinas: restantes.map((rotina) => ({ ...rotina, corpo: semChamadas(rotina.corpo, removida.nome) })),
  }
}

export function folhaDoNo(folhas: Folhas, id: string): string | null {
  if (encontrarNo(folhas.principal, id)) return FOLHA_PRINCIPAL
  const rotina = folhas.rotinas.find((candidata) => candidata.id === id || encontrarNo(candidata.corpo, id))
  return rotina ? rotina.id : null
}

function semChamadas(nos: NoPrograma[], nome: string): NoPrograma[] {
  return nos
    .filter((no) => !(no.tipo === 'acao' && no.bloco.tipo === 'chamar' && no.bloco.nome === nome))
    .map((no): NoPrograma => {
      switch (no.tipo) {
        case 'acao':
          return no
        case 'se':
          return {
            ...no,
            ramos: no.ramos.map((ramo) => ({ ...ramo, corpo: semChamadas(ramo.corpo, nome) })),
            senao: no.senao === null ? null : semChamadas(no.senao, nome),
          }
        case 'enquanto':
        case 'repetir':
        case 'rotina':
          return { ...no, corpo: semChamadas(no.corpo, nome) }
      }
    })
}
