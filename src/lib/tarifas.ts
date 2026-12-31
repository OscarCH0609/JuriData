import { z } from "zod";
import { aCentimos, deCentimos } from "./dinero";

/**
 * Tablas de tarifas por tramos (honorarios o timbres). Cada despacho carga los
 * aranceles vigentes: aquí no hay ningún monto fijo de ley.
 *
 * Cálculo acumulativo por tramos: a la parte del monto que cae en cada tramo se
 * le aplica su porcentaje, y se suma el monto fijo de cada tramo alcanzado.
 */
export const esquemaTramo = z.object({
  desde: z.coerce.number().min(0),
  hasta: z.union([z.coerce.number().positive(), z.null()]),
  porcentaje: z.coerce.number().min(0).max(100),
  fijo: z.coerce.number().min(0).default(0),
});
export type Tramo = z.infer<typeof esquemaTramo>;

export interface DetalleTramo {
  desde: number;
  hasta: number | null;
  base: number;
  porcentaje: number;
  monto: number;
}

export function calcularPorTramos(monto: number, tramos: Tramo[], minimo = 0) {
  const ordenados = [...tramos].sort((a, b) => a.desde - b.desde);
  const detalle: DetalleTramo[] = [];
  let total = 0;
  for (const t of ordenados) {
    if (monto <= t.desde && !(monto === 0 && t.desde === 0)) break;
    const tope = t.hasta === null ? monto : Math.min(monto, t.hasta);
    const base = Math.max(0, tope - t.desde);
    const parte = Math.round((aCentimos(base) * t.porcentaje) / 100) + aCentimos(t.fijo);
    total += parte;
    detalle.push({
      desde: t.desde,
      hasta: t.hasta,
      base,
      porcentaje: t.porcentaje,
      monto: deCentimos(parte),
    });
  }
  const resultado = Math.max(deCentimos(total), minimo);
  return { total: resultado, detalle, seAplicoMinimo: resultado > deCentimos(total) };
}

/**
 * Lee los tramos escritos uno por línea: "desde; hasta; porcentaje; fijo".
 * "hasta" vacío o "*" significa sin tope. Devuelve null si alguna línea no es válida.
 */
export function leerTramos(texto: string): Tramo[] | null {
  const lineas = texto
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const tramos: Tramo[] = [];
  for (const linea of lineas) {
    const [desde, hasta, porcentaje, fijo] = linea.split(/[;\t]/).map((p) =>
      p
        .trim()
        .replace(/[\s₡$]/g, "")
        .replace(",", "."),
    );
    const r = esquemaTramo.safeParse({
      desde,
      hasta: !hasta || hasta === "*" ? null : hasta,
      porcentaje,
      fijo: fijo || 0,
    });
    if (!r.success) return null;
    if (r.data.hasta !== null && r.data.hasta <= r.data.desde) return null;
    tramos.push(r.data);
  }
  return tramos.sort((a, b) => a.desde - b.desde);
}

export function escribirTramos(tramos: Tramo[]): string {
  return tramos.map((t) => [t.desde, t.hasta ?? "*", t.porcentaje, t.fijo].join("; ")).join("\n");
}
