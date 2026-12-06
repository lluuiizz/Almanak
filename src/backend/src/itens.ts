const DANO_DOS_ITENS: Readonly<Record<string, number>> = {
  espada: 2,
  pedra: 1,
  tocha: 1,
};

export function danoDoItem(nome: string | null | undefined): number {
  return nome ? (DANO_DOS_ITENS[nome] ?? 0) : 0;
}
