export const PULSO_FIRME = "pulso_firme";
export const OLHAR_ATENTO = "olhar_atento";

export function danoDoTalento(talento: string | null | undefined): number {
  return talento === PULSO_FIRME ? 1 : 0;
}

export function revelaArmadilhas(talento: string | null | undefined): boolean {
  return talento === OLHAR_ATENTO;
}
