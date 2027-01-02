"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { obtenerContexto } from "@/features/cuentas/contexto";
import { esquemaFicha, esquemaPersona } from "./esquema";
import { CUBETA_FOTOS } from "./fotos";

export interface Conflicto {
  id: string;
  nombre: string;
  relacion: "cliente" | "contraparte";
  identificacion: string | null;
}

export type ResultadoGuardar =
  | { ok: true; id: string }
  | { ok: false; error: "validacion" | "servidor" }
  | { ok: false; error: "conflicto"; conflictos: Conflicto[] };

/** Revisa conflictos de interés sin guardar (para avisar mientras se escribe). */
export async function revisarConflictos(entrada: {
  nombre: string;
  identificacion: string;
  excluir?: string;
}): Promise<Conflicto[]> {
  const datos = z
    .object({
      nombre: z.string().max(300),
      identificacion: z.string().max(30),
      excluir: z.uuid().optional(),
    })
    .safeParse(entrada);
  if (!datos.success) return [];
  const { supabase, despachoId } = await obtenerContexto();
  const { data } = await supabase.rpc("buscar_conflictos", {
    p_despacho_id: despachoId,
    p_nombre: datos.data.nombre,
    p_identificacion: datos.data.identificacion,
    p_excluir: datos.data.excluir ?? null,
  });
  return ((data ?? []) as Conflicto[]).map(({ id, nombre, relacion, identificacion }) => ({
    id,
    nombre,
    relacion,
    identificacion,
  }));
}

/**
 * Crea o actualiza una persona. Si hay posibles conflictos y el usuario todavía
 * no los confirmó, devuelve la lista sin guardar.
 */
export async function guardarPersona(
  entrada: unknown,
  opciones: { id?: string; confirmarConflictos?: boolean } = {},
): Promise<ResultadoGuardar> {
  const datos = esquemaFicha.safeParse(entrada);
  if (!datos.success) return { ok: false, error: "validacion" };
  const id = opciones.id ? z.uuid().parse(opciones.id) : undefined;

  const { supabase, despachoId, usuario } = await obtenerContexto();

  if (!opciones.confirmarConflictos) {
    const conflictos = await revisarConflictos({
      nombre: datos.data.nombre,
      identificacion: datos.data.identificacion ?? "",
      excluir: id,
    });
    if (conflictos.length > 0) return { ok: false, error: "conflicto", conflictos };
  }

  if (id) {
    const { error } = await supabase.from("personas").update(datos.data).eq("id", id);
    if (error) return { ok: false, error: "servidor" };
    revalidatePath("/clientes");
    return { ok: true, id };
  }

  const { data, error } = await supabase
    .from("personas")
    .insert({ ...datos.data, despacho_id: despachoId, creado_por: usuario.id })
    .select("id")
    .single<{ id: string }>();
  if (error || !data) return { ok: false, error: "servidor" };
  revalidatePath("/clientes");
  return { ok: true, id: data.id };
}

export async function eliminarPersona(formData: FormData) {
  const id = z.uuid().parse(formData.get("id"));
  const { supabase, despachoId } = await obtenerContexto();
  // Un cliente con expedientes no se puede borrar (la llave foránea lo impide):
  // se vuelve a su ficha con el aviso en lugar de fingir que se eliminó.
  const { error } = await supabase.from("personas").delete().eq("id", id);
  if (error)
    redirect(`/clientes/${id}?error=${error.code === "23503" ? "tieneExpedientes" : "servidor"}`);
  // Sus fotos no se borran solas: son archivos aparte.
  const carpeta = `${despachoId}/${id}`;
  const { data: fotos } = await supabase.storage.from(CUBETA_FOTOS).list(carpeta);
  if (fotos?.length) {
    const { error: errorFotos } = await supabase.storage
      .from(CUBETA_FOTOS)
      .remove(fotos.map((f) => `${carpeta}/${f.name}`));
    if (errorFotos) console.error("No se pudieron borrar las fotos de una persona eliminada.");
  }
  revalidatePath("/clientes");
  redirect("/clientes");
}

/** Importación masiva desde CSV (ya revisado en la vista previa). */
export async function importarPersonas(
  filas: unknown[],
): Promise<{ importadas: number; rechazadas: number }> {
  if (!Array.isArray(filas) || filas.length > 2000) return { importadas: 0, rechazadas: 0 };
  const { supabase, despachoId, usuario } = await obtenerContexto();

  const validas = [];
  let rechazadas = 0;
  for (const fila of filas) {
    const r = esquemaPersona.safeParse(fila);
    if (r.success) validas.push({ ...r.data, despacho_id: despachoId, creado_por: usuario.id });
    else rechazadas++;
  }
  if (validas.length === 0) return { importadas: 0, rechazadas };

  const { error } = await supabase.from("personas").insert(validas);
  if (error) return { importadas: 0, rechazadas: filas.length };
  revalidatePath("/clientes");
  return { importadas: validas.length, rechazadas };
}
