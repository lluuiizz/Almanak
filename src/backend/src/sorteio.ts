export function sortear<T>(opcoes: readonly T[], semente: number): T {
  if (opcoes.length === 0) {
    throw new Error("o sorteio precisa de ao menos uma opção");
  }
  return opcoes[Math.floor(aleatorio(semente) * opcoes.length)];
}

function aleatorio(semente: number): number {
  let t = (semente + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
