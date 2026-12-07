import { useState } from 'react'
import { rotuloItem } from './programa'
import { TALENTOS } from './talentos'
import type { Personagem } from './tipos'

/** Vida, ataque, alforje e medalhão, ao lado do programador (a partir da fase 9). */
export function PainelPersonagem({
  personagem,
  talento,
}: {
  personagem: Personagem
  talento: string | null
}) {
  const capacidade = personagem.capacidadeDoAlforje
  const medalhao = TALENTOS.find((item) => item.id === talento)
  return (
    <section className="painel-personagem" aria-label="Painel do personagem">
      <div className="painel-linha">
        <span>
          ♥ vida = <strong>{personagem.vida}</strong>
        </span>
        <span>
          ⚔ ataque = <strong>{personagem.ataque}</strong>
        </span>
        {medalhao && (
          <span className="medalhao" title={medalhao.efeito}>
            ★ {medalhao.nome}: {medalhao.constante}
          </span>
        )}
      </div>
      {capacidade !== undefined && (
        <ol className="alforje" aria-label="Alforje">
          {Array.from({ length: capacidade }, (_, i) => (
            <li key={i} className={personagem.alforje[i] ? 'ocupado' : ''}>
              <small>{i}</small>
              {personagem.alforje[i] ? rotuloItem(personagem.alforje[i]) : 'vazio'}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

export function EscolhaTalento({
  erro,
  aoEscolher,
}: {
  erro: string | null
  aoEscolher: (talento: string) => Promise<void>
}) {
  const [enviando, setEnviando] = useState(false)

  async function escolher(id: string) {
    setEnviando(true)
    await aoEscolher(id)
    setEnviando(false)
  }

  return (
    <div className="talento-fundo">
      <div className="talento-dialogo" role="dialog" aria-modal="true" aria-labelledby="talento-titulo">
        <h2 id="talento-titulo">A porta cedeu! Escolha um talento</h2>
        <p>Ele vale para sempre e não pode ser trocado.</p>
        <div className="talento-opcoes">
          {TALENTOS.map((item, i) => (
            <button
              key={item.id}
              type="button"
              autoFocus={i === 0}
              disabled={enviando}
              onClick={() => void escolher(item.id)}
            >
              <strong>★ {item.nome}</strong>
              <span>{item.efeito}</span>
            </button>
          ))}
        </div>
        {erro && <p role="alert">{erro}</p>}
      </div>
    </div>
  )
}
