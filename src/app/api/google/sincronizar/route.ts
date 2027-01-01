import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { sincronizarUsuario } from "@/features/google/sincronizacion";
import { crearClienteAdmin } from "@/lib/supabase/admin";

/**
 * POST /api/google/sincronizar — lo llama el workflow programado cada 15 minutos
 * (Authorization: Bearer CRON_SECRET) y trae los cambios de Google Calendar de
 * todas las cuentas conectadas. Las notificaciones push de Google exigen un
 * dominio verificado, así que con el plan gratuito se usa sondeo periódico.
 */
export async function POST(request: NextRequest) {
  const secreto = process.env.CRON_SECRET ?? "";
  const recibido = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (
    !secreto ||
    recibido.length !== secreto.length ||
    !timingSafeEqual(Buffer.from(recibido), Buffer.from(secreto))
  ) {
    return NextResponse.json({ error: "no autorizado" }, { status: 401 });
  }
  const { data } = await crearClienteAdmin()
    .from("integraciones_google")
    .select("usuario_id")
    .limit(200);
  let cambios = 0;
  for (const fila of data ?? [])
    cambios += (await sincronizarUsuario(fila.usuario_id as string)).cambios;
  return NextResponse.json({ cuentas: data?.length ?? 0, cambios });
}
