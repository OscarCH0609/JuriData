/** Mismo criterio que `expedientes.numero_normalizado`: sin espacios ni minúsculas. */
export function normalizarNumero(numero: string) {
  return numero.replace(/\s+/g, "").toUpperCase();
}

/** Como se guarda y se muestra un número de expediente. */
export function limpiarNumero(numero: string) {
  return numero.trim().replace(/\s+/g, " ").toUpperCase();
}

/** Mismo criterio que `personas.nombre_normalizado`: sin tildes ni mayúsculas. */
export function normalizarNombre(nombre: string) {
  return nombre
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Quita los caracteres con significado propio en un filtro de PostgREST. */
export function paraFiltro(texto: string) {
  return texto.replace(/[%_,()"\\*]/g, " ").trim();
}
