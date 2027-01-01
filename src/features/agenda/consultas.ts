import "server-only";
import { obtenerContexto } from "@/features/cuentas/contexto";

export async function obtenerExpedientesOpcion() {
  const { supabase, despachoId } = await obtenerContexto();
  const { data } = await supabase
    .from("expedientes")
    .select("id, numero, titulo")
    .eq("despacho_id", despachoId)
    .in("estado", ["activo", "suspendido"])
    .order("creado_en", { ascending: false })
    .limit(500)
    .returns<{ id: string; numero: string; titulo: string }[]>();
  return (data ?? []).map((x) => ({ id: x.id, nombre: `${x.numero} · ${x.titulo}` }));
}
