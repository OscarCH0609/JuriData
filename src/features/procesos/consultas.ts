import "server-only";
import { notFound } from "next/navigation";
import { obtenerContexto } from "@/features/cuentas/contexto";
import type { EntradaPlantilla, Plantilla } from "./esquema";

export async function obtenerAreas(soloActivas = true) {
  const { supabase, despachoId } = await obtenerContexto();
  let q = supabase
    .from("areas_practica")
    .select("id, nombre, activa, orden")
    .eq("despacho_id", despachoId)
    .order("orden");
  if (soloActivas) q = q.eq("activa", true);
  const { data } =
    await q.returns<{ id: string; nombre: string; activa: boolean; orden: number }[]>();
  return data ?? [];
}

export async function obtenerPlantilla(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await obtenerContexto();
  const { data } = await supabase
    .from("plantillas_proceso")
    .select("*")
    .eq("id", id)
    .maybeSingle<Plantilla>();
  if (!data) notFound();
  return data;
}

/** Convierte una plantilla guardada en los valores iniciales del editor. */
export function aEntrada(p: Plantilla): EntradaPlantilla {
  return {
    nombre: p.nombre,
    descripcion: p.descripcion ?? "",
    area_id: p.area_id ?? "",
    honorarios_sugeridos: p.honorarios_sugeridos ?? "",
    etapas: p.etapas.map((e) => ({
      nombre: e.nombre,
      descripcion: e.descripcion ?? "",
      plazo_dias: e.plazo_dias ?? "",
      dias_habiles: e.dias_habiles,
      tareas: e.tareas.join("\n"),
    })),
    campos: p.campos.map((c) => ({
      etiqueta: c.etiqueta,
      tipo: c.tipo,
      opciones: c.opciones.join("\n"),
      requerido: c.requerido,
    })),
  };
}
