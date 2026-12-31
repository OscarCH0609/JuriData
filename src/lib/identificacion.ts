// Tipos y validación de identificaciones de Costa Rica.
//
// Formatos (sin guiones):
// - Cédula física: 9 dígitos. Primer dígito 1–9 (provincia o 8 naturalizados, 9 casos especiales).
// - Cédula jurídica: 10 dígitos que empiezan con 2 (Estado), 3 (personas jurídicas) o 4 (instituciones autónomas).
// - DIMEX: 11 o 12 dígitos.
// - NITE: 10 dígitos que empiezan con 5.
// - Pasaporte: 5 a 20 letras o dígitos.

export const TIPOS_IDENTIFICACION = [
  "cedula_fisica",
  "cedula_juridica",
  "dimex",
  "nite",
  "pasaporte",
  "institucion",
] as const;

export type TipoIdentificacion = (typeof TIPOS_IDENTIFICACION)[number];

export function limpiarIdentificacion(valor: string): string {
  return valor.replace(/[^0-9A-Za-z]/g, "").toUpperCase();
}

const PATRONES: Record<TipoIdentificacion, RegExp> = {
  cedula_fisica: /^[1-9]\d{8}$/,
  cedula_juridica: /^[234]\d{9}$/,
  dimex: /^[1-9]\d{10,11}$/,
  nite: /^5\d{9}$/,
  pasaporte: /^[0-9A-Z]{5,20}$/,
  institucion: /^[0-9A-Z]{0,20}$/,
};

export function esIdentificacionValida(tipo: TipoIdentificacion, valor: string): boolean {
  return PATRONES[tipo].test(limpiarIdentificacion(valor));
}

/** Deduce el tipo a partir de los dígitos, para autocompletar el selector. */
export function deducirTipo(valor: string): TipoIdentificacion | null {
  const limpio = limpiarIdentificacion(valor);
  if (PATRONES.cedula_fisica.test(limpio)) return "cedula_fisica";
  if (PATRONES.cedula_juridica.test(limpio)) return "cedula_juridica";
  if (PATRONES.nite.test(limpio)) return "nite";
  if (PATRONES.dimex.test(limpio)) return "dimex";
  return null;
}

/** Formato de lectura: 1-1234-0567, 3-101-456789. */
export function formatearIdentificacion(tipo: TipoIdentificacion | null, valor: string): string {
  const l = limpiarIdentificacion(valor);
  if (tipo === "cedula_fisica" && l.length === 9) return `${l[0]}-${l.slice(1, 5)}-${l.slice(5)}`;
  if ((tipo === "cedula_juridica" || tipo === "nite") && l.length === 10)
    return `${l[0]}-${l.slice(1, 4)}-${l.slice(4)}`;
  return valor.trim();
}

/** Los tipos que se pueden consultar en Hacienda para obtener el nombre. */
export function admiteConsulta(tipo: TipoIdentificacion | null): boolean {
  return (
    tipo === "cedula_fisica" || tipo === "cedula_juridica" || tipo === "dimex" || tipo === "nite"
  );
}
