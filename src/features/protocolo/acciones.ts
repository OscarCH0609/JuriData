"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { EstadoFormulario } from "@/features/configuracion/acciones";
import { obtenerContexto } from "@/features/cuentas/contexto";
import { MONEDAS } from "@/lib/dinero";

export type ReglaProtocolo = "consecutivo" | "folio" | "fecha" | "cerrado" | "excede";
export type EstadoEscritura = EstadoFormulario & { regla?: ReglaProtocolo };

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
// `optional()`: un campo que el formulario no incluye llega como undefined.
const uuidOpcional = z
  .union([z.literal(""), z.uuid()])
  .optional()
  .transform((v) => v || null);
const montoOpcional = z
  .union([z.literal(""), z.coerce.number().min(0).max(999_999_999_999)])
  .transform((v) => (v === "" ? null : v));
const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

async function contextoProtocolo() {
  const ctx = await obtenerContexto();
  return { ...ctx, permitido: ctx.esAdmin || ctx.membresia.permisos.includes("protocolo") };
}

/** Traduce los errores del trigger validar_escritura a una regla legible. */
function reglaDeError(mensaje: string): ReglaProtocolo | undefined {
  if (mensaje.includes("consecutivo")) return "consecutivo";
  if (mensaje.includes("excede")) return "excede";
  if (mensaje.includes("folio")) return "folio";
  if (mensaje.includes("fecha")) return "fecha";
  if (mensaje.includes("cerrado")) return "cerrado";
  return undefined;
}

export async function abrirTomo(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = z
    .object({
      numero: z.coerce.number().int().positive(),
      fecha_apertura: fecha,
      total_folios: z.coerce.number().int().min(1).max(1000),
      notas: textoOpcional(1000),
    })
    .safeParse(Object.fromEntries(formData));
  if (!datos.success) return { error: "validacion" };
  const { supabase, despachoId, usuario, perfil, permitido } = await contextoProtocolo();
  if (!permitido || !perfil.es_notario) return { error: "permiso" };
  const { error } = await supabase
    .from("tomos_protocolo")
    .insert({ ...datos.data, despacho_id: despachoId, notario_id: usuario.id });
  if (error) return { error: error.code === "23505" ? "validacion" : "servidor" };
  revalidatePath("/protocolo");
  return { ok: true };
}

export async function cerrarTomo(formData: FormData) {
  const id = z.uuid().parse(formData.get("id"));
  const { supabase } = await obtenerContexto();
  const hoy = new Date(Date.now() - 6 * 3_600_000).toISOString().slice(0, 10);
  await supabase.from("tomos_protocolo").update({ cerrado_en: hoy }).eq("id", id);
  revalidatePath("/protocolo");
}

export async function asentarEscritura(
  _previo: EstadoEscritura,
  formData: FormData,
): Promise<EstadoEscritura> {
  const datos = z
    .object({
      tomo_id: z.uuid(),
      fecha,
      hora: z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/)]).transform((v) => v || null),
      folio_inicio: z.coerce.number().int().positive(),
      folio_fin: z.coerce.number().int().positive(),
      acto: z.string().trim().min(1).max(300),
      otorgantes: z.string().trim().min(1).max(2000),
      cliente_id: uuidOpcional,
      expediente_id: uuidOpcional,
      moneda: z.enum(MONEDAS),
      cuantia: montoOpcional,
      honorarios: montoOpcional,
      timbres: montoOpcional,
      notas: textoOpcional(2000),
    })
    .refine((d) => d.folio_fin >= d.folio_inicio, { path: ["folio_fin"] })
    .safeParse(Object.fromEntries(formData));
  if (!datos.success) return { error: "validacion" };
  const { supabase, despachoId, usuario, permitido } = await contextoProtocolo();
  if (!permitido) return { error: "permiso" };

  // El número lo asigna el servidor (siguiente del tomo); el trigger lo vuelve a validar.
  const { data: ultima } = await supabase
    .from("escrituras")
    .select("numero")
    .eq("tomo_id", datos.data.tomo_id)
    .order("numero", { ascending: false })
    .limit(1)
    .maybeSingle<{ numero: number }>();
  const { data: tomo } = await supabase
    .from("tomos_protocolo")
    .select("notario_id")
    .eq("id", datos.data.tomo_id)
    .maybeSingle<{ notario_id: string }>();
  if (!tomo) return { error: "validacion" };

  const { error } = await supabase.from("escrituras").insert({
    ...datos.data,
    numero: (ultima?.numero ?? 0) + 1,
    despacho_id: despachoId,
    notario_id: tomo.notario_id ?? usuario.id,
  });
  if (error) {
    const regla = reglaDeError(error.message);
    return regla ? { error: "validacion", regla } : { error: "servidor" };
  }
  revalidatePath("/protocolo", "layout");
  return { ok: true };
}

export async function marcarNoPaso(formData: FormData) {
  const id = z.uuid().parse(formData.get("id"));
  const { supabase } = await obtenerContexto();
  await supabase.from("escrituras").update({ estado: "no_paso" }).eq("id", id);
  revalidatePath("/protocolo", "layout");
}

export async function marcarIndice(formData: FormData) {
  const datos = z
    .object({
      anio: z.coerce.number().int().min(2000).max(2100),
      mes: z.coerce.number().int().min(1).max(12),
      quincena: z.coerce.number().int().min(1).max(2),
      comprobante: textoOpcional(100),
      presentado: z.enum(["si", "no"]),
    })
    .parse({ comprobante: "", ...Object.fromEntries(formData) });
  const { supabase, despachoId, usuario } = await obtenerContexto();
  const { presentado, ...clave } = datos;
  if (presentado === "si") {
    await supabase
      .from("indices_notariales")
      .upsert(
        { ...clave, despacho_id: despachoId, notario_id: usuario.id },
        { onConflict: "notario_id,anio,mes,quincena" },
      );
  } else {
    await supabase
      .from("indices_notariales")
      .delete()
      .eq("notario_id", usuario.id)
      .eq("anio", clave.anio)
      .eq("mes", clave.mes)
      .eq("quincena", clave.quincena);
  }
  revalidatePath("/protocolo", "layout");
  revalidatePath("/escritorio");
}
