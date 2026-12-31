import { diaDeSemana, sumarDias, type Fecha } from "@/lib/plazos";

/** Lunes de la semana de una fecha (la agenda empieza en lunes). */
export function inicioSemana(f: Fecha): Fecha {
  const d = diaDeSemana(f);
  return sumarDias(f, d === 0 ? -6 : 1 - d);
}

export function inicioMes(f: Fecha): Fecha {
  return `${f.slice(0, 7)}-01`;
}

export function sumarMeses(f: Fecha, meses: number): Fecha {
  const [a, m] = f.split("-").map(Number);
  const d = new Date(Date.UTC(a!, m! - 1 + meses, 1));
  return d.toISOString().slice(0, 10);
}

/** Las 6 semanas (42 días) que muestra la cuadrícula del mes. */
export function diasCuadricula(mes: Fecha): Fecha[] {
  const primero = inicioSemana(inicioMes(mes));
  return Array.from({ length: 42 }, (_, i) => sumarDias(primero, i));
}

/** Fecha local de Costa Rica de un instante en UTC. */
export function fechaLocal(iso: string): Fecha {
  return new Date(new Date(iso).getTime() - 6 * 3_600_000).toISOString().slice(0, 10);
}

export function horaLocal(iso: string): string {
  return new Date(new Date(iso).getTime() - 6 * 3_600_000).toISOString().slice(11, 16);
}
