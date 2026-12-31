import "server-only";
import { descifrar, cifrar } from "@/lib/cifrado";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { sumarDias } from "@/lib/plazos";
import {
  actualizarEvento,
  calendarConfigurado,
  borrarEvento,
  ErrorGoogle,
  insertarEvento,
  listarCambios,
  refrescar,
  type EventoGoogle,
} from "./api";

interface Integracion {
  usuario_id: string;
  despacho_id: string;
  calendario_id: string;
  refresh_token_cifrado: string;
  access_token_cifrado: string | null;
  expira_en: string | null;
  sync_token: string | null;
}

interface EventoLocal {
  id: string;
  despacho_id: string;
  titulo: string;
  tipo: string;
  inicio: string;
  fin: string;
  todo_el_dia: boolean;
  lugar: string | null;
  notas: string | null;
  google_event_id: string | null;
  creado_por: string | null;
  origen: "juridata" | "google";
}

/** Sin credenciales de Google o sin service_role (desarrollo local), la sincronización no hace nada. */
function disponible() {
  return calendarConfigurado() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

async function integracionDe(usuarioId: string) {
  if (!disponible()) return null;
  const admin = crearClienteAdmin();
  const { data } = await admin
    .from("integraciones_google")
    .select("*")
    .eq("usuario_id", usuarioId)
    .maybeSingle<Integracion>();
  return data;
}

/** Access token vigente, refrescándolo si vence en menos de un minuto. */
async function tokenVigente(integracion: Integracion): Promise<string> {
  const vence = integracion.expira_en ? new Date(integracion.expira_en).getTime() : 0;
  if (integracion.access_token_cifrado && vence - Date.now() > 60_000) {
    return descifrar(integracion.access_token_cifrado);
  }
  const tokens = await refrescar(descifrar(integracion.refresh_token_cifrado));
  await crearClienteAdmin()
    .from("integraciones_google")
    .update({
      access_token_cifrado: cifrar(tokens.access_token),
      expira_en: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
      ultimo_error: null,
    })
    .eq("usuario_id", integracion.usuario_id);
  return tokens.access_token;
}

async function registrarError(usuarioId: string, error: unknown) {
  // Sin datos personales: solo la operación y el código HTTP.
  const texto = error instanceof ErrorGoogle ? error.message : "error inesperado";
  await crearClienteAdmin()
    .from("integraciones_google")
    .update({ ultimo_error: texto.slice(0, 200) })
    .eq("usuario_id", usuarioId);
}

/** Evento de JuriData → formato de Google. Los de todo el día usan fechas (fin exclusivo). */
export function aGoogle(
  e: Pick<EventoLocal, "id" | "titulo" | "inicio" | "fin" | "todo_el_dia" | "lugar" | "notas">,
): Partial<EventoGoogle> {
  const fechaCr = (iso: string) =>
    new Date(new Date(iso).getTime() - 6 * 3_600_000).toISOString().slice(0, 10);
  return {
    summary: e.titulo,
    location: e.lugar ?? undefined,
    description: e.notas ?? undefined,
    start: e.todo_el_dia ? { date: fechaCr(e.inicio) } : { dateTime: e.inicio },
    end: e.todo_el_dia ? { date: sumarDias(fechaCr(e.fin), 1) } : { dateTime: e.fin },
    extendedProperties: { private: { juridata_id: e.id } },
  };
}

/** Evento de Google → columnas de JuriData. */
export function deGoogle(g: EventoGoogle) {
  const todoElDia = Boolean(g.start?.date);
  const inicio = todoElDia
    ? `${g.start!.date}T06:00:00Z`
    : new Date(g.start?.dateTime ?? Date.now()).toISOString();
  const fin = todoElDia
    ? `${sumarDias(g.end?.date ?? g.start!.date!, -1)}T06:00:00Z`
    : new Date(g.end?.dateTime ?? g.start?.dateTime ?? Date.now()).toISOString();
  return {
    titulo: (g.summary ?? "").slice(0, 200) || "(sin título)",
    lugar: g.location?.slice(0, 300) ?? null,
    notas: g.description?.slice(0, 5000) ?? null,
    inicio,
    fin: fin < inicio ? inicio : fin,
    todo_el_dia: todoElDia,
    google_actualizado: g.updated ?? null,
  };
}

/** Envía a Google un evento creado o editado en JuriData (al calendario de quien lo creó). */
export async function empujarEvento(eventoId: string) {
  if (!disponible()) return;
  const admin = crearClienteAdmin();
  const { data: e } = await admin
    .from("eventos")
    .select("*")
    .eq("id", eventoId)
    .maybeSingle<EventoLocal>();
  if (!e?.creado_por) return;
  const integracion = await integracionDe(e.creado_por);
  if (!integracion || integracion.despacho_id !== e.despacho_id) return;
  try {
    const token = await tokenVigente(integracion);
    const cuerpo = aGoogle(e);
    if (e.google_event_id) {
      await actualizarEvento(token, integracion.calendario_id, e.google_event_id, cuerpo);
    } else {
      const creado = await insertarEvento(token, integracion.calendario_id, cuerpo);
      await admin
        .from("eventos")
        .update({ google_event_id: creado.id, google_actualizado: creado.updated })
        .eq("id", e.id);
    }
  } catch (error) {
    await registrarError(integracion.usuario_id, error);
  }
}

/** Borra en Google un evento que se eliminó en JuriData. */
export async function quitarDeGoogle(usuarioId: string | null, googleEventId: string | null) {
  if (!usuarioId || !googleEventId) return;
  const integracion = await integracionDe(usuarioId);
  if (!integracion) return;
  try {
    await borrarEvento(await tokenVigente(integracion), integracion.calendario_id, googleEventId);
  } catch (error) {
    if (!(error instanceof ErrorGoogle && (error.estado === 404 || error.estado === 410))) {
      await registrarError(integracion.usuario_id, error);
    }
  }
}

/** Trae a JuriData los cambios hechos en Google Calendar desde la última vez. */
export async function sincronizarUsuario(usuarioId: string) {
  const admin = crearClienteAdmin();
  const integracion = await integracionDe(usuarioId);
  if (!integracion) return { cambios: 0 };

  try {
    const token = await tokenVigente(integracion);
    let resultado;
    try {
      resultado = await listarCambios(token, integracion.calendario_id, integracion.sync_token);
    } catch (error) {
      if (error instanceof ErrorGoogle && error.estado === 410) {
        resultado = await listarCambios(token, integracion.calendario_id, null);
      } else throw error;
    }

    let cambios = 0;
    for (const g of resultado.eventos) {
      const idLocal = g.extendedProperties?.private?.juridata_id;
      const { data: existente } = await admin
        .from("eventos")
        .select("id, etapa_id, google_actualizado")
        .eq("despacho_id", integracion.despacho_id)
        .or(idLocal ? `id.eq.${idLocal},google_event_id.eq.${g.id}` : `google_event_id.eq.${g.id}`)
        .maybeSingle<{ id: string; etapa_id: string | null; google_actualizado: string | null }>();

      if (g.status === "cancelled") {
        // Los vencimientos de etapa no se borran desde Google: los manda el expediente.
        if (existente && !existente.etapa_id) {
          await admin.from("eventos").delete().eq("id", existente.id);
          cambios++;
        }
        continue;
      }
      if (!g.start) continue;
      const datos = deGoogle(g);
      if (existente) {
        if (existente.google_actualizado && g.updated && g.updated <= existente.google_actualizado)
          continue;
        // En los vencimientos de etapa solo se respeta el título y las notas: la fecha la calcula JuriData.
        const cambiosPermitidos = existente.etapa_id
          ? {
              titulo: datos.titulo,
              notas: datos.notas,
              google_actualizado: datos.google_actualizado,
            }
          : datos;
        await admin
          .from("eventos")
          .update({ ...cambiosPermitidos, google_event_id: g.id })
          .eq("id", existente.id);
      } else {
        await admin.from("eventos").insert({
          ...datos,
          despacho_id: integracion.despacho_id,
          tipo: "otro",
          origen: "google",
          google_event_id: g.id,
          creado_por: usuarioId,
          recordatorio_enviado: true, // Google ya avisa sus propios eventos
        });
      }
      cambios++;
    }

    await admin
      .from("integraciones_google")
      .update({
        sync_token: resultado.syncToken,
        ultima_sincronizacion: new Date().toISOString(),
        ultimo_error: null,
      })
      .eq("usuario_id", usuarioId);
    return { cambios };
  } catch (error) {
    await registrarError(usuarioId, error);
    return { cambios: 0, error: true };
  }
}
