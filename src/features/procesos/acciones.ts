"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { obtenerContexto } from "@/features/cuentas/contexto";
import { claveCampo, esquemaPlantilla, type Plantilla } from "./esquema";

export type ResultadoPlantilla =
  { ok: true; id: string } | { ok: false; error: "validacion" | "servidor" };

/** Guarda una plantilla. Si ya existía, publica una versión nueva de la misma familia. */
export async function guardarPlantilla(
  entrada: unknown,
  familiaId?: string,
): Promise<ResultadoPlantilla> {
  const datos = esquemaPlantilla.safeParse(entrada);
  if (!datos.success) return { ok: false, error: "validacion" };
  const familia = familiaId ? z.uuid().parse(familiaId) : null;

  const { supabase, despachoId } = await obtenerContexto();
  const usadas = new Set<string>();
  const campos = datos.data.campos.map((c, i) => {
    let clave = claveCampo(c.etiqueta, i);
    while (usadas.has(clave)) clave = `${clave}_${i + 1}`;
    usadas.add(clave);
    return { ...c, clave };
  });

  const { data, error } = await supabase.rpc("guardar_plantilla", {
    p_despacho_id: despachoId,
    p_familia_id: familia,
    p_area_id: datos.data.area_id,
    p_nombre: datos.data.nombre,
    p_descripcion: datos.data.descripcion || null,
    p_honorarios: datos.data.honorarios_sugeridos,
    p_etapas: datos.data.etapas,
    p_campos: campos,
  });
  if (error || !data) return { ok: false, error: "servidor" };
  revalidatePath("/procesos");
  return { ok: true, id: data as string };
}

export async function duplicarPlantilla(formData: FormData) {
  const id = z.uuid().parse(formData.get("id"));
  const { supabase, despachoId } = await obtenerContexto();
  const { data: p } = await supabase
    .from("plantillas_proceso")
    .select("*")
    .eq("id", id)
    .single<Plantilla>();
  if (!p) return;
  const { data } = await supabase.rpc("guardar_plantilla", {
    p_despacho_id: despachoId,
    p_familia_id: null,
    p_area_id: p.area_id,
    p_nombre: `${p.nombre} (copia)`,
    p_descripcion: p.descripcion,
    p_honorarios: p.honorarios_sugeridos,
    p_etapas: p.etapas,
    p_campos: p.campos,
  });
  revalidatePath("/procesos");
  if (data) redirect(`/procesos/${data as string}`);
}

export async function archivarPlantilla(formData: FormData) {
  const id = z.uuid().parse(formData.get("id"));
  const archivar = formData.get("archivar") === "1";
  const { supabase } = await obtenerContexto();
  await supabase.from("plantillas_proceso").update({ archivada: archivar }).eq("id", id);
  revalidatePath("/procesos");
}

/** Áreas de práctica (Configuración). */
export async function crearArea(_previo: unknown, formData: FormData) {
  const nombre = z.string().trim().min(1).max(100).safeParse(formData.get("nombre"));
  if (!nombre.success) return { error: "validacion" as const };
  const { supabase, despachoId } = await obtenerContexto();
  const { count } = await supabase
    .from("areas_practica")
    .select("id", { count: "exact", head: true })
    .eq("despacho_id", despachoId);
  const { error } = await supabase
    .from("areas_practica")
    .insert({ despacho_id: despachoId, nombre: nombre.data, orden: (count ?? 0) + 1 });
  if (error) return { error: "servidor" as const };
  revalidatePath("/configuracion/areas");
  return { ok: true };
}

export async function alternarArea(formData: FormData) {
  const id = z.uuid().parse(formData.get("id"));
  const activa = formData.get("activa") === "1";
  const { supabase } = await obtenerContexto();
  await supabase.from("areas_practica").update({ activa }).eq("id", id);
  revalidatePath("/configuracion/areas");
}
