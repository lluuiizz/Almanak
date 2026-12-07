export const TALENTOS = [
  {
    id: 'pulso_firme',
    nome: 'Pulso firme',
    efeito: 'Seus ataques ficam mais fortes: +1 de dano (DANO_TALENTO = 1).',
    constante: 'DANO_TALENTO = 1',
  },
  {
    id: 'olhar_atento',
    nome: 'Olhar atento',
    efeito: 'Você enxerga armadilhas e ganha a pergunta "existe armadilha à frente?".',
    constante: 'sensor de armadilha',
  },
]

export function nomeDoTalento(id: string): string {
  return TALENTOS.find((talento) => talento.id === id)?.nome ?? id
}
