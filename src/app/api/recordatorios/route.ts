import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { enviarCorreo } from "@/features/recordatorios/correo";
import { interpolar, textosRecordatorio } from "@/features/recordatorios/textos";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { hoyCostaRica, sumarDias } from "@/lib/plazos";

interface Pendiente {
  id: string;
  titulo: string;
  inicio: string;
  despacho: { dias_recordatorio: number; nombre: string } | null;
  responsable: { correo: string; idioma: "es" | "en" } | null;
}

function autorizado(request: NextRequest) {
  const secreto = process.env.CRON_SECRET;
  const recibido = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!secreto || recibido.length !== secreto.length) return false;
  return timingSafeEqual(Buffer.from(recibido), Buffer.from(secreto));
}

/**
 * POST /api/recordatorios — lo llama una vez al día el workflow
 * .github/workflows/recordatorios.yml con el encabezado Authorization: Bearer CRON_SECRET.
 * Manda un correo por cada evento que vence dentro de los días de aviso del despacho.
 */
export async function POST(request: NextRequest) {
  if (!autorizado(request)) return NextResponse.json({ error: "no autorizado" }, { status: 401 });

  const admin = crearClienteAdmin();
  const hoy = hoyCostaRica();
  const limite = sumarDias(hoy, 31);
  const { data, error } = await admin
    .from("eventos")
    .select(
      "id, titulo, inicio, despacho:despachos(dias_recordatorio, nombre), responsable:perfiles!eventos_creado_por_fkey(correo, idioma)",
    )
    .eq("recordatorio_enviado", false)
    .gte("inicio", `${hoy}T06:00:00Z`)
    .lt("inicio", `${limite}T06:00:00Z`)
    .limit(500)
    .returns<Pendiente[]>();
  if (error) return NextResponse.json({ error: "consulta" }, { status: 500 });

  let enviados = 0;
  for (const e of data ?? []) {
    if (!e.despacho || !e.responsable?.correo) continue;
    const fecha = new Date(new Date(e.inicio).getTime() - 6 * 3_600_000).toISOString().slice(0, 10);
    if (fecha > sumarDias(hoy, e.despacho.dias_recordatorio)) continue;

    const textos = textosRecordatorio(e.responsable.idioma);
    const ok = await enviarCorreo({
      para: e.responsable.correo,
      asunto: interpolar(textos.asunto, { titulo: e.titulo, fecha }),
      texto: interpolar(textos.cuerpo, { titulo: e.titulo, fecha, despacho: e.despacho.nombre }),
    });
    if (ok) {
      await admin.from("eventos").update({ recordatorio_enviado: true }).eq("id", e.id);
      enviados++;
    }
  }
  // Solo cifras: nunca nombres, correos ni títulos en la respuesta o los logs.
  return NextResponse.json({ revisados: data?.length ?? 0, enviados });
}
