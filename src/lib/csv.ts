/**
 * Lector de CSV mínimo (RFC 4180): comillas, comillas dobles escapadas y saltos
 * de línea dentro de comillas. Detecta coma o punto y coma (Excel en español
 * exporta con punto y coma).
 */
export function leerCsv(texto: string): string[][] {
  const limpio = texto.replace(/^\uFEFF/, "");
  const primeraLinea = limpio.split(/\r?\n/, 1)[0] ?? "";
  const separador =
    (primeraLinea.match(/;/g)?.length ?? 0) > (primeraLinea.match(/,/g)?.length ?? 0) ? ";" : ",";

  const filas: string[][] = [];
  let fila: string[] = [];
  let campo = "";
  let enComillas = false;

  for (let i = 0; i < limpio.length; i++) {
    const c = limpio[i];
    if (enComillas) {
      if (c === '"') {
        if (limpio[i + 1] === '"') {
          campo += '"';
          i++;
        } else enComillas = false;
      } else campo += c;
    } else if (c === '"') enComillas = true;
    else if (c === separador) {
      fila.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && limpio[i + 1] === "\n") i++;
      fila.push(campo);
      filas.push(fila);
      fila = [];
      campo = "";
    } else campo += c;
  }
  if (campo !== "" || fila.length > 0) {
    fila.push(campo);
    filas.push(fila);
  }
  return filas.filter((f) => f.some((v) => v.trim() !== ""));
}

/** Convierte filas en objetos usando la primera fila como encabezados normalizados. */
export function csvAObjetos(filas: string[][]): Record<string, string>[] {
  const [encabezados, ...resto] = filas;
  if (!encabezados) return [];
  const claves = encabezados.map((e) =>
    e
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "_"),
  );
  return resto.map((f) => Object.fromEntries(claves.map((k, i) => [k, (f[i] ?? "").trim()])));
}

/**
 * Escribe un CSV listo para abrir en Excel: BOM UTF-8 (para tildes y ₡),
 * punto y coma como separador (Excel en español lo espera) y comillas donde haga falta.
 * Las celdas que empiezan con = + - @ se prefijan con ' para evitar inyección de fórmulas.
 */
export function escribirCsv(
  filas: (string | number | null | undefined)[][],
  separador = ";",
): string {
  const celda = (valor: string | number | null | undefined) => {
    if (valor === null || valor === undefined) return "";
    let texto = typeof valor === "number" ? String(valor) : valor;
    if (typeof valor === "string" && /^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
    return /["\n\r]/.test(texto) || texto.includes(separador)
      ? `"${texto.replace(/"/g, '""')}"`
      : texto;
  };
  return "\uFEFF" + filas.map((f) => f.map(celda).join(separador)).join("\r\n") + "\r\n";
}
