// Aritmética de dinero en céntimos enteros: 0.1 + 0.2 no debe dar 0.30000000000000004.
// Postgres guarda numeric(14,2); PostgREST lo entrega como número o texto.

export type Moneda = "CRC" | "USD";
export const MONEDAS: readonly Moneda[] = ["CRC", "USD"];

export function aCentimos(valor: number | string | null | undefined): number {
  if (valor === null || valor === undefined || valor === "") return 0;
  return Math.round(Number(valor) * 100);
}

export function deCentimos(centimos: number): number {
  return centimos / 100;
}

/** Suma exacta de montos con dos decimales. */
export function sumar(...valores: (number | string | null | undefined)[]): number {
  return deCentimos(valores.reduce<number>((total, v) => total + aCentimos(v), 0));
}

/** IVA redondeado a dos decimales, igual que la columna generada en Postgres. */
export function calcularIva(base: number, tasa: number): number {
  return deCentimos(Math.round((aCentimos(base) * tasa) / 100));
}
