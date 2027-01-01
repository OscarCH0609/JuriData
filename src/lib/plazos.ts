// Cálculo de plazos en días hábiles para Costa Rica.
//
// Trabaja con fechas de calendario "yyyy-MM-dd" (sin hora ni zona horaria) para
// que el resultado no dependa del huso horario del servidor.
// Se excluyen sábados, domingos, feriados de ley (Código de Trabajo, art. 148,
// incluido Jueves y Viernes Santo según la Pascua de cada año) y los días que el
// despacho marque como inhábiles (vacaciones colectivas del Poder Judicial,
// traslados de feriados, cierres).

export type Fecha = string; // yyyy-MM-dd

export interface Feriado {
  fecha: Fecha;
  nombre: string;
}

function aFecha(anio: number, mes: number, dia: number): Fecha {
  return `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

function partes(fecha: Fecha) {
  const [a, m, d] = fecha.split("-").map(Number);
  return { anio: a!, mes: m!, dia: d! };
}

/** Suma días naturales a una fecha. */
export function sumarDias(fecha: Fecha, dias: number): Fecha {
  const { anio, mes, dia } = partes(fecha);
  const d = new Date(Date.UTC(anio, mes - 1, dia + dias));
  return aFecha(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/** 0 = domingo … 6 = sábado */
export function diaDeSemana(fecha: Fecha): number {
  const { anio, mes, dia } = partes(fecha);
  return new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay();
}

/** Domingo de Pascua (algoritmo anónimo gregoriano de Meeus/Jones/Butcher). */
export function domingoDePascua(anio: number): Fecha {
  const a = anio % 19;
  const b = Math.floor(anio / 100);
  const c = anio % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return aFecha(anio, mes, dia);
}

const cacheFeriados = new Map<number, Feriado[]>();

/** Feriados de ley de un año. Los nombres se traducen en la interfaz por su clave. */
export function feriadosCostaRica(anio: number): Feriado[] {
  const guardados = cacheFeriados.get(anio);
  if (guardados) return guardados;
  const pascua = domingoDePascua(anio);
  const lista: Feriado[] = [
    { fecha: aFecha(anio, 1, 1), nombre: "anioNuevo" },
    { fecha: sumarDias(pascua, -3), nombre: "juevesSanto" },
    { fecha: sumarDias(pascua, -2), nombre: "viernesSanto" },
    { fecha: aFecha(anio, 4, 11), nombre: "juanSantamaria" },
    { fecha: aFecha(anio, 5, 1), nombre: "trabajador" },
    { fecha: aFecha(anio, 7, 25), nombre: "anexionNicoya" },
    { fecha: aFecha(anio, 8, 2), nombre: "virgenAngeles" },
    { fecha: aFecha(anio, 8, 15), nombre: "diaMadre" },
    { fecha: aFecha(anio, 8, 31), nombre: "personaNegra" },
    { fecha: aFecha(anio, 9, 15), nombre: "independencia" },
    { fecha: aFecha(anio, 12, 1), nombre: "abolicionEjercito" },
    { fecha: aFecha(anio, 12, 25), nombre: "navidad" },
  ].sort((x, y) => x.fecha.localeCompare(y.fecha));
  cacheFeriados.set(anio, lista);
  return lista;
}

export function esFinDeSemana(fecha: Fecha): boolean {
  const d = diaDeSemana(fecha);
  return d === 0 || d === 6;
}

export function esInhabil(fecha: Fecha, extras: ReadonlySet<Fecha> = new Set()): boolean {
  if (esFinDeSemana(fecha) || extras.has(fecha)) return true;
  return feriadosCostaRica(partes(fecha).anio).some((f) => f.fecha === fecha);
}

/**
 * Suma un plazo a partir de una fecha. El día de inicio no cuenta (el plazo
 * empieza a correr el día siguiente). En días naturales, si el último día cae en
 * un día inhábil, el vencimiento pasa al siguiente día hábil.
 */
export function sumarPlazo(
  desde: Fecha,
  dias: number,
  habiles: boolean,
  extras: ReadonlySet<Fecha> = new Set(),
): Fecha {
  if (!habiles) {
    let fin = sumarDias(desde, dias);
    while (esInhabil(fin, extras)) fin = sumarDias(fin, 1);
    return fin;
  }
  let fecha = desde;
  let restantes = dias;
  while (restantes > 0) {
    fecha = sumarDias(fecha, 1);
    if (!esInhabil(fecha, extras)) restantes--;
  }
  return fecha;
}

/** Días naturales entre hoy y una fecha (negativo si ya pasó). */
export function diasHasta(fecha: Fecha, hoy: Fecha): number {
  const a = partes(hoy);
  const b = partes(fecha);
  return Math.round(
    (Date.UTC(b.anio, b.mes - 1, b.dia) - Date.UTC(a.anio, a.mes - 1, a.dia)) / 86_400_000,
  );
}

/** Fecha de hoy en Costa Rica (UTC−6, sin horario de verano). */
export function hoyCostaRica(ahora: Date = new Date()): Fecha {
  const cr = new Date(ahora.getTime() - 6 * 60 * 60 * 1000);
  return aFecha(cr.getUTCFullYear(), cr.getUTCMonth() + 1, cr.getUTCDate());
}

export type EstadoPlazo = "vencido" | "porVencer" | "aTiempo";

export function estadoPlazo(vencimiento: Fecha, hoy: Fecha, umbral = 3): EstadoPlazo {
  const d = diasHasta(vencimiento, hoy);
  if (d < 0) return "vencido";
  if (d <= umbral) return "porVencer";
  return "aTiempo";
}
