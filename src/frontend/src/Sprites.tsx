import type { ReactElement } from 'react'

interface PropsSprite {
  className?: string
  rotulo?: string
}

function acessivel(rotulo?: string) {
  return rotulo ? { role: 'img', 'aria-label': rotulo } : { 'aria-hidden': true }
}

export function Heroi({ className, rotulo }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 64 64" {...acessivel(rotulo)}>
      <ellipse cx="32" cy="58" rx="16" ry="4" fill="#00000035" />
      <path d="M14 56q2-18 18-18t18 18z" fill="#4c97ff" stroke="#1d4f91" strokeWidth="3" />
      <circle cx="32" cy="28" r="14" fill="#ffd9b3" stroke="#8a5a3c" strokeWidth="3" />
      <circle cx="27" cy="28" r="2.4" fill="#1f2a44" />
      <circle cx="37" cy="28" r="2.4" fill="#1f2a44" />
      <path d="M27 34q5 4 10 0" stroke="#1f2a44" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M15 22q17-20 34 0z" fill="#ff7a3d" stroke="#a8461a" strokeWidth="3" strokeLinejoin="round" />
      <path d="M12 22h40" stroke="#a8461a" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

export function SetaOlhar({ className }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 4l16 8-16 8 4-8z" fill="#ffb703" stroke="#7a4f00" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}

export function Inimigo({ className, rotulo }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 64 64" {...acessivel(rotulo)}>
      <ellipse cx="32" cy="56" rx="20" ry="4" fill="#00000030" />
      <path d="M10 54q0-36 22-36t22 36z" fill="#9b5de5" stroke="#4b2385" strokeWidth="3" />
      <circle cx="24" cy="36" r="5" fill="#fff" />
      <circle cx="40" cy="36" r="5" fill="#fff" />
      <circle cx="25" cy="37" r="2.5" fill="#1f2a44" />
      <circle cx="41" cy="37" r="2.5" fill="#1f2a44" />
      <path d="M18 26l8 4M46 26l-8 4" stroke="#4b2385" strokeWidth="3" strokeLinecap="round" />
      <path d="M25 46q7-5 14 0" fill="none" stroke="#4b2385" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function Bandeira({ className, rotulo }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 64 64" {...acessivel(rotulo)}>
      <ellipse cx="22" cy="56" rx="13" ry="4" fill="#00000030" />
      <rect x="18" y="8" width="5" height="48" rx="2" fill="#6b4a2b" />
      <path d="M23 10h28l-8 10 8 10H23z" fill="#ff4d6d" stroke="#a4133c" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  )
}

export function Porta({ className, rotulo, aberta }: PropsSprite & { aberta?: boolean }) {
  if (aberta) {
    return (
      <svg className={className} viewBox="0 0 64 64" {...acessivel(rotulo)}>
        <path d="M12 60V26q20-24 40 0v34z" fill="#3b2614" stroke="#5c3311" strokeWidth="4" />
        <path d="M40 60V22l12 6v32z" fill="#a0612b" stroke="#5c3311" strokeWidth="3" />
      </svg>
    )
  }
  return (
    <svg className={className} viewBox="0 0 64 64" {...acessivel(rotulo)}>
      <path d="M12 60V26q20-24 40 0v34z" fill="#a0612b" stroke="#5c3311" strokeWidth="4" />
      <path d="M32 8v52M12 40h40" stroke="#5c3311" strokeWidth="3" />
      <rect x="26" y="34" width="12" height="12" rx="3" fill="#ffd166" stroke="#5c3311" strokeWidth="3" />
    </svg>
  )
}

export function Portao({ className, rotulo, aberto }: PropsSprite & { aberto?: boolean }) {
  if (aberto) {
    return (
      <svg className={className} viewBox="0 0 64 64" {...acessivel(rotulo)}>
        <path d="M8 60V14h8v46M48 60V14h8v46" fill="#7c8597" stroke="#454c5a" strokeWidth="3" />
        <path d="M16 14l10 4v42M48 14l-10 4v42" fill="none" stroke="#5f6675" strokeWidth="4" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg className={className} viewBox="0 0 64 64" {...acessivel(rotulo)}>
      <rect x="8" y="10" width="48" height="50" rx="4" fill="#7c8597" stroke="#454c5a" strokeWidth="3" />
      <path d="M18 12v46M28 12v46M38 12v46M48 12v46M8 24h48M8 46h48" stroke="#454c5a" strokeWidth="4" />
    </svg>
  )
}

export function Espada({ className, rotulo }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 64 64" {...acessivel(rotulo)}>
      <path d="M44 8h12v12L30 46 18 34z" fill="#eef3fa" stroke="#3d4a63" strokeWidth="4" strokeLinejoin="round" />
      <path d="M14 36l14 14M18 46l-8 8" stroke="#8b5a2b" strokeWidth="7" strokeLinecap="round" />
    </svg>
  )
}

export function Chave({ className, rotulo }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 64 64" {...acessivel(rotulo)}>
      <circle cx="20" cy="32" r="11" fill="#ffd166" stroke="#9a6400" strokeWidth="4" />
      <circle cx="20" cy="32" r="4" fill="#9bd46a" />
      <path d="M31 32h24M47 32v9M54 32v7" stroke="#9a6400" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

export function Tocha({ className, rotulo }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 64 64" {...acessivel(rotulo)}>
      <path d="M28 30h8l-2 28h-4z" fill="#8b5a2b" stroke="#5c3311" strokeWidth="3" />
      <path d="M32 6c8 8 10 14 6 22h-12c-4-8 0-14 6-22z" fill="#ff7a3d" stroke="#c2410c" strokeWidth="3" />
      <path d="M32 16c3 4 4 7 2 12h-4c-2-5-1-8 2-12z" fill="#ffd166" />
    </svg>
  )
}

export function Pedra({ className, rotulo }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 64 64" {...acessivel(rotulo)}>
      <path d="M12 48l6-20 16-8 16 10 4 18z" fill="#a5acb8" stroke="#5f6675" strokeWidth="4" strokeLinejoin="round" />
      <path d="M24 30l8 6 10-4" fill="none" stroke="#7c8597" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function Pocao({ className, rotulo }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 64 64" {...acessivel(rotulo)}>
      <path d="M26 8h12v12l12 16a14 14 0 0 1-12 22H26a14 14 0 0 1-12-22l12-16z" fill="#ff8fa3" stroke="#a4133c" strokeWidth="4" strokeLinejoin="round" />
      <path d="M17 40h30" stroke="#a4133c" strokeWidth="3" />
      <rect x="24" y="4" width="16" height="6" rx="2" fill="#8b5a2b" />
    </svg>
  )
}

export function Bau({ className, rotulo }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 64 64" {...acessivel(rotulo)}>
      <path d="M8 30q0-16 24-16t24 16z" fill="#c07a35" stroke="#5c3311" strokeWidth="4" />
      <rect x="8" y="30" width="48" height="24" rx="3" fill="#a0612b" stroke="#5c3311" strokeWidth="4" />
      <rect x="27" y="26" width="10" height="12" rx="2" fill="#ffd166" stroke="#5c3311" strokeWidth="3" />
    </svg>
  )
}

export function Espinhos({ className, rotulo }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 64 64" {...acessivel(rotulo)}>
      <path d="M6 56l8-26 8 26 8-26 8 26 8-26 8 26z" fill="#d5dae3" stroke="#5f6675" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  )
}

export function Armadilha({ className, rotulo }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 64 64" {...acessivel(rotulo)}>
      <ellipse cx="32" cy="40" rx="24" ry="12" fill="#5f6675" stroke="#363b45" strokeWidth="3" />
      <path d="M12 38l6-10 6 10 6-10 6 10 6-10 6 10 6-10" fill="none" stroke="#d5dae3" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  )
}

export function MarcoX({ className, rotulo }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 64 64" {...acessivel(rotulo)}>
      <path d="M18 18L46 46M46 18L18 46" stroke="#e85d04" strokeWidth="9" strokeLinecap="round" />
    </svg>
  )
}

export function Nuvem({ className }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M18 44h30a10 10 0 0 0 0-20 14 14 0 0 0-26-2 11 11 0 0 0-4 22z" fill="#fff" stroke="#b7c4dc" strokeWidth="3" />
    </svg>
  )
}

export function Coracao({ className, rotulo }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 24 24" {...acessivel(rotulo)}>
      <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" fill="#ff4d6d" stroke="#a4133c" strokeWidth="2" />
    </svg>
  )
}

export function Medalha({ className, rotulo }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 24 24" {...acessivel(rotulo)}>
      <circle cx="12" cy="14" r="7" fill="#ffb703" stroke="#9a6400" strokeWidth="2" />
      <path d="M8 2l4 6 4-6" fill="none" stroke="#e63946" strokeWidth="3" />
      <path d="M12 10.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z" fill="#fff6d6" />
    </svg>
  )
}

export function Estrela({ className, rotulo }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 24 24" {...acessivel(rotulo)}>
      <path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7-6.3-3.6-6.3 3.6 1.5-7L2 9.3l7-.8z" fill="#ffb703" stroke="#9a6400" strokeWidth="1.5" />
    </svg>
  )
}

export function Coruja({ className }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="32" cy="38" rx="22" ry="22" fill="#a8754a" stroke="#5c3a1e" strokeWidth="3" />
      <circle cx="24" cy="32" r="9" fill="#fff" />
      <circle cx="40" cy="32" r="9" fill="#fff" />
      <circle cx="25" cy="33" r="4" fill="#1f2a44" />
      <circle cx="39" cy="33" r="4" fill="#1f2a44" />
      <path d="M29 42l3 5 3-5z" fill="#ffb703" />
      <path d="M12 20l8 6M52 20l-8 6" stroke="#5c3a1e" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

export function Livro({ className }: PropsSprite) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="6" y="10" width="52" height="44" rx="10" fill="#ffb703" stroke="#9a6400" strokeWidth="4" />
      <path d="M32 14v36" stroke="#9a6400" strokeWidth="4" />
      <path d="M14 24h12M14 32h12M38 24h12M38 32h12" stroke="#fff6d6" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

const ITENS: Record<string, (props: PropsSprite) => ReactElement> = {
  espada: Espada,
  chave: Chave,
  tocha: Tocha,
  pedra: Pedra,
  pocao: Pocao,
}

export function Item({ className, rotulo, conteudo }: PropsSprite & { conteudo?: string }) {
  const Desenho = (conteudo && ITENS[conteudo]) || Bau
  return <Desenho className={className} rotulo={rotulo} />
}
