import "server-only";
import { limpiarIdentificacion } from "@/lib/identificacion";

/**
 * Consulta de nombre por número de identificación.
 *
 * Hoy la única fuente gratuita y oficial con API es la consulta pública de
 * contribuyentes del Ministerio de Hacienda (api.hacienda.go.cr/fe/ae). Solo
 * conoce a quienes están inscritos en Hacienda; si no aparece, el usuario
 * escribe el nombre a mano. La interfaz permite agregar otra fuente (por
 * ejemplo un convenio con el TSE) sin tocar los formularios. Ver ADR 0004.
 */
export interface ResultadoIdentidad {
  nombre: string;
  tipo: "fisica" | "juridica";
  fuente: "hacienda";
}

export interface ProveedorIdentidad {
  consultar(identificacion: string): Promise<ResultadoIdentidad | null>;
}

const TIPOS_HACIENDA: Record<string, "fisica" | "juridica"> = {
  "01": "fisica",
  "02": "juridica",
  "03": "fisica", // DIMEX
  "04": "fisica", // NITE
};

/** Pasa "MARIA FERNANDA ROJAS" a "Maria Fernanda Rojas" (solo personas físicas). */
export function nombrePropio(texto: string): string {
  return texto
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(^|[\s'-])(\p{L})/gu, (_, sep: string, letra: string) => sep + letra.toUpperCase())
    .replace(/\b(De|Del|La|Las|Los|Y)\b/g, (p) => (p === "Y" ? "y" : p.toLowerCase()));
}

export const proveedorHacienda: ProveedorIdentidad = {
  async consultar(identificacion) {
    const numero = limpiarIdentificacion(identificacion);
    if (!/^\d{9,12}$/.test(numero)) return null;

    const respuesta = await fetch(
      `https://api.hacienda.go.cr/fe/ae?identificacion=${encodeURIComponent(numero)}`,
      {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(6000),
        // Los datos de contribuyentes cambian poco: se guardan un día en la caché de Next.
        next: { revalidate: 60 * 60 * 24 },
      },
    );
    if (!respuesta.ok) return null;

    const datos = (await respuesta.json()) as { nombre?: unknown; tipoIdentificacion?: unknown };
    if (typeof datos.nombre !== "string" || datos.nombre.trim() === "") return null;

    const tipo = TIPOS_HACIENDA[String(datos.tipoIdentificacion)] ?? "fisica";
    const nombre = tipo === "fisica" ? nombrePropio(datos.nombre) : datos.nombre.trim();
    return { nombre, tipo, fuente: "hacienda" };
  },
};

export const proveedores: ProveedorIdentidad[] = [proveedorHacienda];

export async function consultarIdentidad(identificacion: string) {
  for (const proveedor of proveedores) {
    try {
      const resultado = await proveedor.consultar(identificacion);
      if (resultado) return resultado;
    } catch {
      // Una fuente caída no debe romper el formulario: se sigue con la próxima.
    }
  }
  return null;
}
