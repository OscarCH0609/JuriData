import "server-only";
import { obtenerContexto } from "@/features/cuentas/contexto";

/** Miembros activos del despacho (para elegir responsable). */
export async function obtenerMiembros() {
  const { supabase, despachoId } = await obtenerContexto();
  const { data } = await supabase
    .from("miembros_despacho")
    .select("usuario_id, perfil:perfiles(nombre, correo)")
    .eq("despacho_id", despachoId)
    .eq("activo", true)
    .in("rol", ["abogado", "asistente"])
    .returns<{ usuario_id: string; perfil: { nombre: string; correo: string } }[]>();
  return (data ?? []).map((m) => ({
    id: m.usuario_id,
    nombre: m.perfil.nombre || m.perfil.correo,
  }));
}

export async function obtenerPersonasOpcion(relacion: "cliente" | "contraparte") {
  const { supabase, despachoId } = await obtenerContexto();
  const { data } = await supabase
    .from("personas")
    .select("id, nombre")
    .eq("despacho_id", despachoId)
    .eq("relacion", relacion)
    .order("nombre")
    .limit(1000)
    .returns<{ id: string; nombre: string }[]>();
  return data ?? [];
}
