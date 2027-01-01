import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { aCentimos, deCentimos } from "@/lib/dinero";
import { sumarDias, type Fecha } from "@/lib/plazos";

export interface PlazoDeEtapa {
  id: string;
  nombre: string;
  inicio: Fecha | null;
  vencimiento: Fecha;
  expediente: {
    id: string;
    titulo: string;
    area_id: string | null;
    cliente: { nombre: string } | null;
  };
}

export interface EventoProximo {
  id: string;
  titulo: string;
  tipo: "audiencia" | "vencimiento" | "cita" | "firma" | "otro";
  inicio: string;
  todo_el_dia: boolean;
  etapa_id: string | null;
  expediente: {
    id: string;
    area_id: string | null;
    cliente: { nombre: string } | null;
  } | null;
  persona: { nombre: string } | null;
}

export interface ExpedienteReciente {
  id: string;
  titulo: string;
  area_id: string | null;
  cliente: { nombre: string } | null;
  responsable: { nombre: string; correo: string } | null;
  etapas: { nombre: string; orden: number; completada: string | null }[];
}

const CLIENTE = "cliente:personas!expedientes_cliente_id_fkey(nombre)";

/** Etapas sin completar: las vencidas más recientes y las que vencen hasta `fin`. */
export async function plazosDeEtapas(
  supabase: SupabaseClient,
  despachoId: string,
  hoy: Fecha,
  fin: Fecha,
) {
  const base = () =>
    supabase
      .from("etapas_expediente")
      .select(
        `id, nombre, inicio, vencimiento, expediente:expedientes!inner(id, titulo, area_id, estado, ${CLIENTE})`,
        { count: "exact" },
      )
      .eq("despacho_id", despachoId)
      .is("completada", null)
      .eq("expediente.estado", "activo");
  const [vencidos, proximos] = await Promise.all([
    base()
      .lt("vencimiento", hoy)
      .order("vencimiento", { ascending: false })
      .limit(5)
      .returns<PlazoDeEtapa[]>(),
    base()
      .gte("vencimiento", hoy)
      .lte("vencimiento", fin)
      .order("vencimiento")
      .limit(30)
      .returns<PlazoDeEtapa[]>(),
  ]);
  return {
    vencidos: (vencidos.data ?? []).reverse(),
    totalVencidos: vencidos.count ?? 0,
    proximos: proximos.data ?? [],
    totalProximos: proximos.count ?? 0,
  };
}

/** Eventos de la agenda desde hoy hasta `fin`, en hora de Costa Rica. */
export async function eventosProximos(
  supabase: SupabaseClient,
  despachoId: string,
  hoy: Fecha,
  fin: Fecha,
) {
  const { data } = await supabase
    .from("eventos")
    .select(
      `id, titulo, tipo, inicio, todo_el_dia, etapa_id, expediente:expedientes(id, area_id, ${CLIENTE}), persona:personas(nombre)`,
    )
    .eq("despacho_id", despachoId)
    .gte("inicio", `${hoy}T06:00:00Z`)
    .lt("inicio", `${sumarDias(fin, 1)}T06:00:00Z`)
    .order("inicio")
    .limit(60)
    .returns<EventoProximo[]>();
  return data ?? [];
}

export async function expedientesRecientes(supabase: SupabaseClient, despachoId: string) {
  const { data, count } = await supabase
    .from("expedientes")
    .select(
      `id, titulo, area_id, ${CLIENTE}, responsable:perfiles!expedientes_responsable_id_fkey(nombre, correo), etapas:etapas_expediente(nombre, orden, completada)`,
      { count: "exact" },
    )
    .eq("despacho_id", despachoId)
    .eq("estado", "activo")
    .order("actualizado_en", { ascending: false })
    .limit(6)
    .returns<ExpedienteReciente[]>();
  return { lista: data ?? [], total: count ?? 0 };
}

const PAGINA = 1000; // tope de filas por consulta de Supabase

/** Total cobrado en colones en cada uno de los últimos seis meses. */
export async function cobradoPorMes(supabase: SupabaseClient, despachoId: string, hoy: Fecha) {
  const [anio, mes] = hoy.split("-").map(Number);
  const meses = Array.from({ length: 6 }, (_, i) =>
    new Date(Date.UTC(anio!, mes! - 6 + i, 1)).toISOString().slice(0, 7),
  );
  const centimos = new Map(meses.map((m) => [m, 0]));
  for (let desde = 0; ; desde += PAGINA) {
    const { data } = await supabase
      .from("pagos")
      .select("fecha, monto")
      .eq("despacho_id", despachoId)
      .eq("moneda", "CRC")
      .gte("fecha", `${meses[0]}-01`)
      .lte("fecha", hoy)
      .order("id")
      .range(desde, desde + PAGINA - 1)
      .returns<{ fecha: Fecha; monto: number }[]>();
    for (const p of data ?? []) {
      const m = p.fecha.slice(0, 7);
      centimos.set(m, (centimos.get(m) ?? 0) + aCentimos(p.monto));
    }
    if ((data ?? []).length < PAGINA) break;
  }
  return meses.map((m) => ({ mes: m, total: deCentimos(centimos.get(m) ?? 0) }));
}
