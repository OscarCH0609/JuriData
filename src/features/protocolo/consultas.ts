import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  claveQuincena,
  indicesPendientes,
  vencimientoIndice,
  type Quincena,
} from "@/lib/protocolo";
import type { Fecha } from "@/lib/plazos";

export interface Escritura {
  id: string;
  numero: number;
  fecha: string;
  hora: string | null;
  folio_inicio: number;
  folio_fin: number;
  acto: string;
  otorgantes: string;
  moneda: "CRC" | "USD";
  cuantia: number | null;
  honorarios: number | null;
  timbres: number | null;
  estado: "autorizada" | "no_paso";
  tomo: { numero: number } | null;
}

export const COLUMNAS_ESCRITURA =
  "id, numero, fecha, hora, folio_inicio, folio_fin, acto, otorgantes, moneda, cuantia, honorarios, timbres, estado, tomo:tomos_protocolo(numero)";

/** Índices quincenales vencidos o por vencer de un notario. */
export async function estadoIndices(
  supabase: SupabaseClient,
  notarioId: string,
  hoy: Fecha,
  inhabiles: Set<Fecha>,
): Promise<(Quincena & { vence: Fecha })[]> {
  const { data } = await supabase
    .from("indices_notariales")
    .select("anio, mes, quincena")
    .eq("notario_id", notarioId)
    .returns<Quincena[]>();
  const presentadas = new Set((data ?? []).map(claveQuincena));
  return indicesPendientes(hoy, presentadas).map((q) => ({
    ...q,
    vence: vencimientoIndice(q, inhabiles),
  }));
}
