import { CONFIGURACION, MODULOS } from "@/features/modulos/modulos";

export interface RutaAnterior {
  ruta: string;
  /** Clave de `navegacion.volver` en messages/*.json. */
  clave: string;
}

const RUTAS_DE_MODULO: { id: string; ruta: string }[] = [...MODULOS, CONFIGURACION];

/**
 * Pantalla a la que lleva la flecha de retroceso: siempre la que contiene a la
 * actual. No usa el historial del navegador porque, después de guardar,
 * devolvería al formulario ya enviado, y al abrir un enlace directo no habría
 * a dónde volver.
 */
export function rutaAnterior(
  rutaActual: string,
  { modulos, anio }: { modulos: string[]; anio?: string | null },
): RutaAnterior | null {
  const [raiz, ...resto] = rutaActual.split("/").filter(Boolean);
  const modulo = RUTAS_DE_MODULO.find((m) => m.ruta === `/${raiz}`);
  if (!modulo || modulo.id === "escritorio") return null;

  // Portada de un módulo: se vuelve al escritorio, si la persona tiene acceso.
  if (resto.length === 0)
    return modulos.includes("escritorio") ? { ruta: "/escritorio", clave: "escritorio" } : null;

  // /clientes/[id]/editar → la ficha; /procesos/[id]/editar → el proceso.
  if (resto.length === 2 && resto[1] === "editar")
    return {
      ruta: `/${raiz}/${resto[0]}`,
      clave: modulo.id === "clientes" ? "ficha" : "proceso",
    };

  // El acuerdo de honorarios se abre desde el expediente.
  if (modulo.id === "cobros" && resto[0] === "acuerdos" && resto[1])
    return { ruta: `/expedientes/${resto[1]}`, clave: "expediente" };

  // Los gastos conservan el año que se estaba viendo.
  const consulta = modulo.id === "reportes" && anio ? `?anio=${encodeURIComponent(anio)}` : "";
  return { ruta: `${modulo.ruta}${consulta}`, clave: modulo.id };
}
