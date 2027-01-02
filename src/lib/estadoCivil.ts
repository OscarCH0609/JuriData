import { normalizarNombre } from "./texto";

export const ESTADOS_CIVILES = [
  "soltero",
  "casado",
  "union_de_hecho",
  "separado",
  "divorciado",
  "viudo",
] as const;

export type EstadoCivil = (typeof ESTADOS_CIVILES)[number];

/** Lee el estado civil de un CSV: «Soltera», «casado/a», «Unión libre»… */
export function leerEstadoCivil(texto: string): string {
  const limpio = normalizarNombre(texto).trim();
  if (/^union( de hecho| libre)?$/.test(limpio)) return "union_de_hecho";
  const sinGenero = limpio.replace(/\s*(\(a\)|\/a)$/, "").replace(/a$/, "o");
  // Lo que no se reconoce queda tal cual, para que la vista previa lo marque.
  return ESTADOS_CIVILES.find((e) => e === sinGenero) ?? limpio;
}
