import { sumarPlazo, type Fecha } from "./plazos";

/**
 * Índice notarial quincenal (Código Notarial, art. 27, reformado por la Ley
 * 10798): se presenta en forma electrónica dentro de los cinco días hábiles
 * siguientes al 15 y al último día de cada mes.
 */
export interface Quincena {
  anio: number;
  mes: number; // 1-12
  quincena: 1 | 2;
}

export const DIAS_PLAZO_INDICE = 5;

function ultimoDia(anio: number, mes: number) {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

const dos = (n: number) => String(n).padStart(2, "0");

export function quincenaDe(fecha: Fecha): Quincena {
  const [a, m, d] = fecha.split("-").map(Number) as [number, number, number];
  return { anio: a, mes: m, quincena: d <= 15 ? 1 : 2 };
}

export function rangoQuincena(q: Quincena): { desde: Fecha; hasta: Fecha } {
  const base = `${q.anio}-${dos(q.mes)}`;
  return q.quincena === 1
    ? { desde: `${base}-01`, hasta: `${base}-15` }
    : { desde: `${base}-16`, hasta: `${base}-${dos(ultimoDia(q.anio, q.mes))}` };
}

export function vencimientoIndice(q: Quincena, inhabiles: Set<Fecha> = new Set()): Fecha {
  return sumarPlazo(rangoQuincena(q).hasta, DIAS_PLAZO_INDICE, true, inhabiles);
}

export function quincenaAnterior(q: Quincena): Quincena {
  if (q.quincena === 2) return { ...q, quincena: 1 };
  return q.mes === 1
    ? { anio: q.anio - 1, mes: 12, quincena: 2 }
    : { anio: q.anio, mes: q.mes - 1, quincena: 2 };
}

export function claveQuincena(q: Quincena) {
  return `${q.anio}-${dos(q.mes)}-${q.quincena}`;
}

/**
 * Quincenas ya cerradas cuyo índice no consta como presentado, de las últimas
 * `cuantas` (la más reciente primero).
 */
export function indicesPendientes(hoy: Fecha, presentadas: Set<string>, cuantas = 6): Quincena[] {
  const pendientes: Quincena[] = [];
  let q = quincenaAnterior(quincenaDe(hoy));
  for (let i = 0; i < cuantas; i++) {
    if (!presentadas.has(claveQuincena(q))) pendientes.push(q);
    q = quincenaAnterior(q);
  }
  return pendientes;
}
