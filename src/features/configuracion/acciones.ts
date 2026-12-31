"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { obtenerContexto } from "@/features/cuentas/contexto";
import { MODULOS } from "@/features/modulos/modulos";

export type EstadoFormulario = { ok?: boolean; error?: "validacion" | "servidor" | "permiso" };

const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable();

const IDS_MODULOS = MODULOS.map((m) => m.id) as [string, ...string[]];

export async function guardarPreferencias(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = z
    .object({ formato_hora: z.enum(["12h", "24h"]) })
    .safeParse({ formato_hora: formData.get("formato_hora") });
  if (!datos.success) return { error: "validacion" };

  const { supabase, usuario } = await obtenerContexto();
  const { error } = await supabase.from("perfiles").update(datos.data).eq("id", usuario.id);
  if (error) return { error: "servidor" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function guardarPerfil(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = z
    .object({
      nombre: z.string().trim().min(1).max(200),
      carne_abogado: textoOpcional(20),
      es_notario: z.boolean(),
    })
    .safeParse({
      nombre: formData.get("nombre"),
      carne_abogado: formData.get("carne_abogado") ?? "",
      es_notario: formData.get("es_notario") === "on",
    });
  if (!datos.success) return { error: "validacion" };

  const { supabase, usuario } = await obtenerContexto();
  const { error } = await supabase.from("perfiles").update(datos.data).eq("id", usuario.id);
  if (error) return { error: "servidor" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function guardarDespacho(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = z
    .object({
      nombre: z.string().trim().min(2).max(200),
      cedula_juridica: textoOpcional(20),
      direccion: textoOpcional(500),
      telefono: textoOpcional(30),
      correo: z
        .union([z.literal(""), z.email()])
        .transform((v) => (v === "" ? null : v))
        .nullable(),
      prefijo_expediente: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z0-9]{1,10}$/),
      dias_recordatorio: z.coerce.number().int().min(0).max(30),
      tasa_iva: z.coerce.number().min(0).max(100),
    })
    .safeParse({
      prefijo_expediente: formData.get("prefijo_expediente") ?? "EXP",
      dias_recordatorio: formData.get("dias_recordatorio") ?? 3,
      tasa_iva: formData.get("tasa_iva") ?? 13,
      nombre: formData.get("nombre"),
      cedula_juridica: formData.get("cedula_juridica") ?? "",
      direccion: formData.get("direccion") ?? "",
      telefono: formData.get("telefono") ?? "",
      correo: formData.get("correo") ?? "",
    });
  if (!datos.success) return { error: "validacion" };

  const { supabase, despachoId, esAdmin } = await obtenerContexto();
  if (!esAdmin) return { error: "permiso" };
  const { error } = await supabase.from("despachos").update(datos.data).eq("id", despachoId);
  if (error) return { error: "servidor" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function invitarAsistente(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = z
    .object({
      correo: z.email().max(254),
      permisos: z.array(z.enum(IDS_MODULOS)),
    })
    .safeParse({
      correo: String(formData.get("correo") ?? "")
        .trim()
        .toLowerCase(),
      permisos: formData.getAll("permisos"),
    });
  if (!datos.success) return { error: "validacion" };

  const { supabase, despachoId, esAdmin, usuario } = await obtenerContexto();
  if (!esAdmin) return { error: "permiso" };
  const { error } = await supabase.from("invitaciones").insert({
    despacho_id: despachoId,
    correo: datos.data.correo,
    rol: "asistente",
    permisos: datos.data.permisos,
    invitado_por: usuario.id,
  });
  if (error) return { error: "servidor" };
  revalidatePath("/configuracion/equipo");
  return { ok: true };
}

export async function anularInvitacion(formData: FormData) {
  const id = z.uuid().parse(formData.get("id"));
  const { supabase } = await obtenerContexto();
  await supabase.from("invitaciones").delete().eq("id", id);
  revalidatePath("/configuracion/equipo");
}

export async function actualizarMiembro(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = z
    .object({
      id: z.uuid(),
      permisos: z.array(z.enum(IDS_MODULOS)),
      activo: z.boolean(),
    })
    .safeParse({
      id: formData.get("id"),
      permisos: formData.getAll("permisos"),
      activo: formData.get("activo") === "on",
    });
  if (!datos.success) return { error: "validacion" };

  const { supabase, esAdmin } = await obtenerContexto();
  if (!esAdmin) return { error: "permiso" };
  // RLS impide que el administrador se modifique a sí mismo o toque otro despacho.
  const { error } = await supabase
    .from("miembros_despacho")
    .update({ permisos: datos.data.permisos, activo: datos.data.activo })
    .eq("id", datos.data.id);
  if (error) return { error: "servidor" };
  revalidatePath("/configuracion/equipo");
  return { ok: true };
}
