import { esInhabil, sumarDias, type Fecha } from "@/lib/plazos";

/** Días hábiles visibles: algunos ya pasados, hoy (si es hábil) y los próximos. */
export function diasVisibles(
  hoy: Fecha,
  inhabiles: ReadonlySet<Fecha>,
  antes = 3,
  despues = 6,
): Fecha[] {
  const pasados: Fecha[] = [];
  const futuros: Fecha[] = esInhabil(hoy, inhabiles) ? [] : [hoy];
  const meta = futuros.length + despues;
  for (let f = sumarDias(hoy, -1); pasados.length < antes; f = sumarDias(f, -1)) {
    if (!esInhabil(f, inhabiles)) pasados.unshift(f);
  }
  for (let f = sumarDias(hoy, 1); futuros.length < meta; f = sumarDias(f, 1)) {
    if (!esInhabil(f, inhabiles)) futuros.push(f);
  }
  return [...pasados, ...futuros];
}

/**
 * Columna del último día hábil que no pasa de `fecha`. Un vencimiento en día
 * inhábil se dibuja antes, nunca después, para no dar días de más.
 */
export function columnaDeFin(fecha: Fecha, dias: readonly Fecha[]): number {
  return Math.max(
    0,
    dias.findLastIndex((d) => d <= fecha),
  );
}

/** Columna del primer día hábil desde `fecha`. */
export function columnaDeInicio(fecha: Fecha, dias: readonly Fecha[]): number {
  const i = dias.findIndex((d) => d >= fecha);
  return i < 0 ? dias.length - 1 : i;
}

/** Posición de la barra de un plazo dentro de los días visibles. */
export function posicionDePlazo(
  plazo: { inicio: Fecha | null; vencimiento: Fecha },
  dias: readonly Fecha[],
) {
  const fin = columnaDeFin(plazo.vencimiento, dias);
  const desde = plazo.inicio ?? plazo.vencimiento;
  return {
    inicio: Math.min(columnaDeInicio(desde, dias), fin),
    fin,
    empiezaAntes: desde < dias[0]!,
  };
}
