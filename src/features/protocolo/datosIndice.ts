import "server-only";
import { obtenerContexto } from "@/features/cuentas/contexto";
import { rangoQuincena, type Quincena } from "@/lib/protocolo";
import { COLUMNAS_ESCRITURA, type Escritura } from "./consultas";

export function leerQuincena(
  sp: { anio?: string; mes?: string; q?: string },
  porDefecto: Quincena,
): Quincena {
  const anio = Number(sp.anio);
  const mes = Number(sp.mes);
  const q = Number(sp.q);
  if (anio >= 2000 && anio <= 2100 && mes >= 1 && mes <= 12 && (q === 1 || q === 2))
    return { anio, mes, quincena: q };
  return porDefecto;
}

/** Escrituras de una quincena (las que no pasaron también van al índice). */
export async function escriturasDeQuincena(q: Quincena) {
  const { supabase, usuario } = await obtenerContexto();
  const { desde, hasta } = rangoQuincena(q);
  const [{ data }, { data: presentado }] = await Promise.all([
    supabase
      .from("escrituras")
      .select(COLUMNAS_ESCRITURA)
      .eq("notario_id", usuario.id)
      .gte("fecha", desde)
      .lte("fecha", hasta)
      .order("fecha")
      .order("numero")
      .returns<Escritura[]>(),
    supabase
      .from("indices_notariales")
      .select("presentado_en, comprobante")
      .eq("notario_id", usuario.id)
      .eq("anio", q.anio)
      .eq("mes", q.mes)
      .eq("quincena", q.quincena)
      .maybeSingle<{ presentado_en: string; comprobante: string | null }>(),
  ]);
  return { escrituras: data ?? [], presentado };
}
