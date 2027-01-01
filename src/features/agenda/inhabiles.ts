import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Fecha } from "@/lib/plazos";

/** Días inhábiles extra del despacho, como conjunto para el cálculo de plazos. */
export async function obtenerInhabiles(supabase: SupabaseClient, despachoId: string) {
  const { data } = await supabase
    .from("dias_inhabiles")
    .select("fecha")
    .eq("despacho_id", despachoId)
    .returns<{ fecha: Fecha }[]>();
  return new Set((data ?? []).map((d) => d.fecha));
}
