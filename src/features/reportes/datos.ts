import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CargoReporte, GastoReporte, PagoReporte } from "./calculos";

/** Trae los movimientos de un año para los reportes (RLS limita al despacho). */
export async function datosDelAnio(supabase: SupabaseClient, despachoId: string, anio: number) {
  const desde = `${anio}-01-01`;
  const hasta = `${anio}-12-31`;
  const [{ data: cargos }, { data: pagos }, { data: gastos }] = await Promise.all([
    supabase
      .from("cargos")
      .select("fecha, tipo, moneda, monto, iva")
      .eq("despacho_id", despachoId)
      .gte("fecha", desde)
      .lte("fecha", hasta)
      .returns<CargoReporte[]>(),
    supabase
      .from("pagos")
      .select("fecha, moneda, monto")
      .eq("despacho_id", despachoId)
      .gte("fecha", desde)
      .lte("fecha", hasta)
      .returns<PagoReporte[]>(),
    supabase
      .from("gastos_despacho")
      .select("fecha, moneda, monto, iva")
      .eq("despacho_id", despachoId)
      .gte("fecha", desde)
      .lte("fecha", hasta)
      .returns<GastoReporte[]>(),
  ]);
  return { cargos: cargos ?? [], pagos: pagos ?? [], gastos: gastos ?? [] };
}

export function anioValido(valor: string | undefined, porDefecto: number) {
  const n = Number(valor);
  return Number.isInteger(n) && n >= 2000 && n <= 2100 ? n : porDefecto;
}
