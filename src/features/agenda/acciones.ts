"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { EstadoFormulario } from "@/features/configuracion/acciones";
import { obtenerContexto } from "@/features/cuentas/contexto";
import { sumarPlazo } from "@/lib/plazos";
import { empujarEvento, quitarDeGoogle } from "@/features/google/sincronizacion";
import { obtenerInhabiles } from "./inhabiles";

const TIPOS = ["audiencia", "vencimiento", "cita", "firma", "otro"] as const;

/** Fecha y hora local de Costa Rica (UTC−6) → ISO en UTC. */
function aUtc(fecha: string, hora: string) {
  return new Date(`${fecha}T${hora || "00:00"}:00-06:00`).toISOString();
}

const esquemaEvento = z
  .object({
    id: z.union([z.literal(""), z.uuid()]).optional(),
    titulo: z.string().trim().min(1).max(200),
    tipo: z.enum(TIPOS),
    fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    hora_inicio: z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/)]),
    hora_fin: z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/)]),
    todo_el_dia: z.boolean(),
    expediente_id: z.union([z.literal(""), z.uuid()]).transform((v) => v || null),
    lugar: z
      .string()
      .trim()
      .max(300)
      .transform((v) => v || null),
    notas: z
      .string()
      .trim()
      .max(5000)
      .transform((v) => v || null),
  })
  .refine((d) => d.todo_el_dia || d.hora_inicio !== "", { path: ["hora_inicio"] });

export async function guardarEvento(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = esquemaEvento.safeParse({
    ...Object.fromEntries(formData),
    todo_el_dia: formData.get("todo_el_dia") === "on",
  });
  if (!datos.success) return { error: "validacion" };
  const d = datos.data;
  const inicio = d.todo_el_dia ? aUtc(d.fecha, "00:00") : aUtc(d.fecha, d.hora_inicio);
  let fin = d.todo_el_dia ? inicio : aUtc(d.fecha, d.hora_fin || d.hora_inicio);
  if (fin < inicio) fin = inicio;

  const { supabase, despachoId, usuario } = await obtenerContexto();
  const fila = {
    titulo: d.titulo,
    tipo: d.tipo,
    inicio,
    fin,
    todo_el_dia: d.todo_el_dia,
    expediente_id: d.expediente_id,
    lugar: d.lugar,
    notas: d.notas,
  };
  const { data: guardado, error } = d.id
    ? await supabase
        .from("eventos")
        .update({ ...fila, recordatorio_enviado: false })
        .eq("id", d.id)
        .select("id")
        .single()
    : await supabase
        .from("eventos")
        .insert({ ...fila, despacho_id: despachoId, creado_por: usuario.id })
        .select("id")
        .single();
  if (error || !guardado) return { error: "servidor" };
  await empujarEvento(guardado.id as string);
  revalidatePath("/agenda");
  redirect(`/agenda?fecha=${d.fecha}`);
}

export async function eliminarEvento(formData: FormData) {
  const id = z.uuid().parse(formData.get("id"));
  const { supabase } = await obtenerContexto();
  const { data: borrado } = await supabase
    .from("eventos")
    .delete()
    .eq("id", id)
    .select("creado_por, google_event_id")
    .maybeSingle<{ creado_por: string | null; google_event_id: string | null }>();
  if (borrado) await quitarDeGoogle(borrado.creado_por, borrado.google_event_id);
  revalidatePath("/agenda");
  redirect("/agenda");
}

/** Calculadora independiente de plazos (no guarda nada). */
export async function calcularPlazo(
  _previo: { resultado?: string; error?: boolean },
  formData: FormData,
): Promise<{ resultado?: string; error?: boolean }> {
  const datos = z
    .object({
      desde: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      dias: z.coerce.number().int().min(0).max(3650),
      habiles: z.boolean(),
    })
    .safeParse({
      desde: formData.get("desde"),
      dias: formData.get("dias"),
      habiles: formData.get("tipo") === "habiles",
    });
  if (!datos.success) return { error: true };
  const { supabase, despachoId } = await obtenerContexto();
  const extras = await obtenerInhabiles(supabase, despachoId);
  return { resultado: sumarPlazo(datos.data.desde, datos.data.dias, datos.data.habiles, extras) };
}

export async function agregarInhabil(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = z
    .object({
      desde: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      hasta: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
      descripcion: z.string().trim().max(200),
    })
    .safeParse(Object.fromEntries(formData));
  if (!datos.success) return { error: "validacion" };
  const { desde, descripcion } = datos.data;
  const hasta = datos.data.hasta || desde;
  if (hasta < desde) return { error: "validacion" };

  const fechas: string[] = [];
  for (let f = desde; f <= hasta && fechas.length < 120;) {
    fechas.push(f);
    const d = new Date(`${f}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    f = d.toISOString().slice(0, 10);
  }
  const { supabase, despachoId, esAdmin } = await obtenerContexto();
  if (!esAdmin) return { error: "permiso" };
  const { error } = await supabase.from("dias_inhabiles").upsert(
    fechas.map((fecha) => ({ despacho_id: despachoId, fecha, descripcion })),
    {
      onConflict: "despacho_id,fecha",
    },
  );
  if (error) return { error: "servidor" };
  revalidatePath("/configuracion/dias-inhabiles");
  return { ok: true };
}

export async function quitarInhabil(formData: FormData) {
  const id = z.uuid().parse(formData.get("id"));
  const { supabase } = await obtenerContexto();
  await supabase.from("dias_inhabiles").delete().eq("id", id);
  revalidatePath("/configuracion/dias-inhabiles");
}
