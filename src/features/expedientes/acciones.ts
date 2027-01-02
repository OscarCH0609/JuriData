"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { obtenerInhabiles } from "@/features/agenda/inhabiles";
import type { EstadoFormulario } from "@/features/configuracion/acciones";
import { obtenerContexto } from "@/features/cuentas/contexto";
import { empujarEvento, quitarDeGoogle } from "@/features/google/sincronizacion";
import type { CampoGuardado, Plantilla } from "@/features/procesos/esquema";
import { hoyCostaRica, sumarPlazo, type Fecha } from "@/lib/plazos";
import { limpiarNumero, normalizarNumero } from "@/lib/texto";
import type { EtapaExpediente } from "./tipos";

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const numeroExpediente = z.string().max(40).transform(limpiarNumero).pipe(z.string().min(1));

const esquemaNuevo = z.object({
  numero: numeroExpediente,
  titulo: z.string().trim().min(1).max(300),
  cliente_id: z.uuid(),
  contraparte_id: z.union([z.literal(""), z.uuid()]).transform((v) => v || null),
  plantilla_id: z.uuid(),
  numero_judicial: z
    .string()
    .trim()
    .max(40)
    .transform((v) => v || null),
  oficina: z
    .string()
    .trim()
    .max(200)
    .transform((v) => v || null),
  responsable_id: z.uuid(),
  honorarios_pactados: z
    .union([z.literal(""), z.coerce.number().min(0).max(999_999_999_999)])
    .transform((v) => (v === "" ? null : v)),
  apertura: fecha,
});

export type EstadoNuevo = { error?: "validacion" | "servidor" | "numeroUsado"; campo?: string };

/** Código de Postgres para un valor único repetido. */
const REPETIDO = "23505";

export interface UsoDeNumero {
  id: string;
  numero: string;
  titulo: string;
}

/** Busca si un número ya lo tiene otro expediente del despacho. */
export async function consultarNumero(
  numero: string,
  excluir?: string,
): Promise<UsoDeNumero | null> {
  const datos = z
    .object({ numero: z.string().min(1).max(40), excluir: z.uuid().optional() })
    .safeParse({ numero, excluir });
  if (!datos.success) return null;
  const { supabase, despachoId } = await obtenerContexto();
  let consulta = supabase
    .from("expedientes")
    .select("id, numero, titulo")
    .eq("despacho_id", despachoId)
    .eq("numero_normalizado", normalizarNumero(datos.data.numero));
  if (datos.data.excluir) consulta = consulta.neq("id", datos.data.excluir);
  const { data } = await consulta.maybeSingle<UsoDeNumero>();
  return data;
}

/** Vencimiento y evento de agenda de una etapa que empieza hoy (o en `inicio`). */
async function programarEtapa(
  etapa: Pick<EtapaExpediente, "id" | "nombre" | "plazo_dias" | "dias_habiles">,
  inicio: Fecha,
  ctx: {
    despachoId: string;
    expedienteId: string;
    numero: string;
    usuarioId: string;
    extras: Set<Fecha>;
  },
) {
  const { supabase } = await obtenerContexto();
  const vencimiento =
    etapa.plazo_dias === null
      ? null
      : sumarPlazo(inicio, etapa.plazo_dias, etapa.dias_habiles, ctx.extras);
  await supabase.from("etapas_expediente").update({ inicio, vencimiento }).eq("id", etapa.id);
  if (vencimiento) {
    // Todo el día en Costa Rica: de 00:00 a 23:59 en UTC−6.
    const { data, error } = await supabase
      .from("eventos")
      .upsert(
        {
          despacho_id: ctx.despachoId,
          expediente_id: ctx.expedienteId,
          etapa_id: etapa.id,
          tipo: "vencimiento",
          titulo: `${ctx.numero} · ${etapa.nombre}`,
          inicio: `${vencimiento}T06:00:00Z`,
          fin: `${vencimiento}T06:00:00Z`,
          todo_el_dia: true,
          creado_por: ctx.usuarioId,
        },
        { onConflict: "etapa_id" },
      )
      .select("id")
      .single();
    // El expediente ya quedó guardado: no se interrumpe, pero la falla se registra.
    if (error) console.error("No se pudo agendar el vencimiento:", error.code, error.message);
    if (data) await empujarEvento(data.id as string);
  }
}

/** Borra el vencimiento de una etapa aquí y en Google Calendar. */
async function borrarVencimiento(
  supabase: Awaited<ReturnType<typeof obtenerContexto>>["supabase"],
  etapaId: string,
) {
  const { data } = await supabase
    .from("eventos")
    .delete()
    .eq("etapa_id", etapaId)
    .select("creado_por, google_event_id")
    .returns<{ creado_por: string | null; google_event_id: string | null }[]>();
  for (const e of data ?? []) await quitarDeGoogle(e.creado_por, e.google_event_id);
}

/** Los vencimientos llevan el número en el título: si cambia, también ahí. */
async function renombrarVencimientos(
  supabase: Awaited<ReturnType<typeof obtenerContexto>>["supabase"],
  expedienteId: string,
  anterior: string,
  nuevo: string,
) {
  const { data } = await supabase
    .from("eventos")
    .select("id, titulo")
    .eq("expediente_id", expedienteId)
    .not("etapa_id", "is", null)
    .returns<{ id: string; titulo: string }[]>();
  for (const e of data ?? []) {
    if (!e.titulo.startsWith(`${anterior} · `)) continue;
    const titulo = nuevo + e.titulo.slice(anterior.length);
    await supabase.from("eventos").update({ titulo }).eq("id", e.id);
    await empujarEvento(e.id);
  }
}

/** Crea un expediente a partir de una plantilla y programa el vencimiento de la primera etapa. */
export async function crearExpediente(
  _previo: EstadoNuevo,
  formData: FormData,
): Promise<EstadoNuevo> {
  const datos = esquemaNuevo.safeParse(Object.fromEntries(formData));
  if (!datos.success) {
    return { error: "validacion", campo: String(datos.error.issues[0]?.path[0] ?? "") };
  }
  const { supabase, despachoId, usuario } = await obtenerContexto();

  const { data: plantilla } = await supabase
    .from("plantillas_proceso")
    .select("*")
    .eq("id", datos.data.plantilla_id)
    .single<Plantilla>();
  if (!plantilla) return { error: "validacion", campo: "plantilla_id" };

  // Valores de los campos personalizados de la plantilla.
  const campos: Record<string, string> = {};
  for (const c of plantilla.campos as CampoGuardado[]) {
    const valor = String(formData.get(`campo_${c.clave}`) ?? "")
      .trim()
      .slice(0, 500);
    if (c.requerido && !valor) return { error: "validacion", campo: `campo_${c.clave}` };
    if (valor) campos[c.clave] = valor;
  }

  const { data: expediente, error } = await supabase
    .from("expedientes")
    .insert({
      ...datos.data,
      despacho_id: despachoId,
      area_id: plantilla.area_id,
      campos,
      creado_por: usuario.id,
    })
    .select("id")
    .single<{ id: string }>();
  // Otra persona pudo usar el número entre la revisión y este momento.
  if (error?.code === REPETIDO) return { error: "numeroUsado", campo: "numero" };
  if (error || !expediente) return { error: "servidor" };

  const { data: etapas, error: errorEtapas } = await supabase
    .from("etapas_expediente")
    .insert(
      plantilla.etapas.map((e, i) => ({
        despacho_id: despachoId,
        expediente_id: expediente.id,
        orden: i + 1,
        nombre: e.nombre,
        descripcion: e.descripcion || null,
        plazo_dias: e.plazo_dias ?? null,
        dias_habiles: e.dias_habiles,
        tareas: e.tareas.map((texto) => ({ texto, hecha: false })),
      })),
    )
    .select("id, nombre, plazo_dias, dias_habiles, orden")
    .order("orden")
    .returns<(EtapaExpediente & { orden: number })[]>();
  if (errorEtapas) return { error: "servidor" };

  const primera = etapas?.[0];
  if (primera) {
    await programarEtapa(primera, datos.data.apertura, {
      despachoId,
      expedienteId: expediente.id,
      numero: datos.data.numero,
      usuarioId: usuario.id,
      extras: await obtenerInhabiles(supabase, despachoId),
    });
  }

  revalidatePath("/expedientes");
  redirect(`/expedientes/${expediente.id}`);
}

/** Marca una etapa como completada y arranca la siguiente. */
export async function completarEtapa(formData: FormData) {
  const id = z.uuid().parse(formData.get("etapa_id"));
  const { supabase, despachoId, usuario } = await obtenerContexto();
  const hoy = hoyCostaRica();

  const { data: etapa } = await supabase
    .from("etapas_expediente")
    .select("id, expediente_id, orden, nombre")
    .eq("id", id)
    .single<{ id: string; expediente_id: string; orden: number; nombre: string }>();
  if (!etapa) return;

  await supabase.from("etapas_expediente").update({ completada: hoy }).eq("id", id);
  await borrarVencimiento(supabase, id);

  const [{ data: siguiente }, { data: expediente }] = await Promise.all([
    supabase
      .from("etapas_expediente")
      .select("id, nombre, plazo_dias, dias_habiles")
      .eq("expediente_id", etapa.expediente_id)
      .eq("orden", etapa.orden + 1)
      .maybeSingle<EtapaExpediente>(),
    supabase
      .from("expedientes")
      .select("numero")
      .eq("id", etapa.expediente_id)
      .single<{ numero: string }>(),
  ]);

  await supabase.from("actuaciones").insert({
    despacho_id: despachoId,
    expediente_id: etapa.expediente_id,
    texto: `✓ ${etapa.nombre}`,
    autor_id: usuario.id,
  });

  if (siguiente && expediente) {
    await programarEtapa(siguiente, hoy, {
      despachoId,
      expedienteId: etapa.expediente_id,
      numero: expediente.numero,
      usuarioId: usuario.id,
      extras: await obtenerInhabiles(supabase, despachoId),
    });
  }
  revalidatePath(`/expedientes/${etapa.expediente_id}`);
}

/** Reabre la última etapa completada (por si se marcó por error). */
export async function reabrirEtapa(formData: FormData) {
  const id = z.uuid().parse(formData.get("etapa_id"));
  const { supabase } = await obtenerContexto();
  const { data: etapa } = await supabase
    .from("etapas_expediente")
    .select("expediente_id, orden")
    .eq("id", id)
    .single<{ expediente_id: string; orden: number }>();
  if (!etapa) return;
  await supabase.from("etapas_expediente").update({ completada: null }).eq("id", id);
  // La siguiente etapa vuelve a quedar sin iniciar.
  const { data: siguiente } = await supabase
    .from("etapas_expediente")
    .select("id")
    .eq("expediente_id", etapa.expediente_id)
    .eq("orden", etapa.orden + 1)
    .maybeSingle<{ id: string }>();
  if (siguiente) {
    await supabase
      .from("etapas_expediente")
      .update({ inicio: null, vencimiento: null })
      .eq("id", siguiente.id);
    await borrarVencimiento(supabase, siguiente.id);
  }
  revalidatePath(`/expedientes/${etapa.expediente_id}`);
}

export async function alternarTarea(formData: FormData) {
  const id = z.uuid().parse(formData.get("etapa_id"));
  const indice = z.coerce.number().int().min(0).max(100).parse(formData.get("indice"));
  const { supabase } = await obtenerContexto();
  const { data: etapa } = await supabase
    .from("etapas_expediente")
    .select("expediente_id, tareas")
    .eq("id", id)
    .single<{ expediente_id: string; tareas: { texto: string; hecha: boolean }[] }>();
  if (!etapa || !etapa.tareas[indice]) return;
  const tareas = etapa.tareas.map((t, i) => (i === indice ? { ...t, hecha: !t.hecha } : t));
  await supabase.from("etapas_expediente").update({ tareas }).eq("id", id);
  revalidatePath(`/expedientes/${etapa.expediente_id}`);
}

export async function agregarActuacion(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = z
    .object({
      expediente_id: z.uuid(),
      texto: z.string().trim().min(1).max(5000),
      interna: z.boolean(),
    })
    .safeParse({
      expediente_id: formData.get("expediente_id"),
      texto: formData.get("texto"),
      interna: formData.get("interna") === "on",
    });
  if (!datos.success) return { error: "validacion" as const };
  const { supabase, despachoId, usuario } = await obtenerContexto();
  const { error } = await supabase
    .from("actuaciones")
    .insert({ ...datos.data, despacho_id: despachoId, autor_id: usuario.id });
  if (error) return { error: "servidor" as const };
  revalidatePath(`/expedientes/${datos.data.expediente_id}`);
  return { ok: true };
}

export async function cambiarEstado(formData: FormData) {
  const datos = z
    .object({ id: z.uuid(), estado: z.enum(["activo", "suspendido", "cerrado", "archivado"]) })
    .parse({ id: formData.get("id"), estado: formData.get("estado") });
  const { supabase } = await obtenerContexto();
  const cerrado = datos.estado === "cerrado" || datos.estado === "archivado";
  await supabase
    .from("expedientes")
    .update({ estado: datos.estado, cerrado_en: cerrado ? hoyCostaRica() : null })
    .eq("id", datos.id);
  revalidatePath(`/expedientes/${datos.id}`);
  revalidatePath("/expedientes");
}

export async function actualizarDatosExpediente(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = z
    .object({
      id: z.uuid(),
      numero: numeroExpediente,
      titulo: z.string().trim().min(1).max(300),
      numero_judicial: z
        .string()
        .trim()
        .max(40)
        .transform((v) => v || null),
      oficina: z
        .string()
        .trim()
        .max(200)
        .transform((v) => v || null),
      responsable_id: z.uuid(),
      honorarios_pactados: z
        .union([z.literal(""), z.coerce.number().min(0).max(999_999_999_999)])
        .transform((v) => (v === "" ? null : v)),
    })
    .safeParse(Object.fromEntries(formData));
  if (!datos.success) return { error: "validacion" as const };
  const { id, ...cambios } = datos.data;
  const { supabase } = await obtenerContexto();
  const { data: previo } = await supabase
    .from("expedientes")
    .select("numero")
    .eq("id", id)
    .single<{ numero: string }>();
  const { error } = await supabase.from("expedientes").update(cambios).eq("id", id);
  if (error?.code === REPETIDO) return { error: "numeroUsado" as const };
  if (error) return { error: "servidor" as const };
  if (previo && previo.numero !== cambios.numero) {
    await renombrarVencimientos(supabase, id, previo.numero, cambios.numero);
  }
  revalidatePath(`/expedientes/${id}`);
  return { ok: true };
}
