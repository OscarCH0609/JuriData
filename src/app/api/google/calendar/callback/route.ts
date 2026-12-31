import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { canjearCodigo, correoDelIdToken, crearCalendario } from "@/features/google/api";
import { sincronizarUsuario } from "@/features/google/sincronizacion";
import { obtenerSesion } from "@/features/cuentas/contexto";
import { cifrar } from "@/lib/cifrado";
import { crearClienteAdmin } from "@/lib/supabase/admin";

function iguales(a: string, b: string) {
  return a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const volver = (resultado: string) =>
    NextResponse.redirect(new URL(`/configuracion/integraciones?${resultado}`, url.origin));

  const almacen = await cookies();
  const esperado = almacen.get("google_oauth_state")?.value ?? "";
  almacen.delete({ name: "google_oauth_state", path: "/api/google/calendar" });
  const estado = url.searchParams.get("state") ?? "";
  const codigo = url.searchParams.get("code");
  if (!esperado || !iguales(estado, esperado)) return volver("error=estado");
  if (!codigo) return volver("error=cancelado");

  const sesion = await obtenerSesion();
  if (!sesion?.membresia) return NextResponse.redirect(new URL("/ingresar", url.origin));

  try {
    const tokens = await canjearCodigo(codigo);
    if (!tokens.refresh_token) return volver("error=sinRefresh");
    if (!tokens.scope.includes("calendar")) return volver("error=alcance");

    // Se crea un calendario propio "JuriData" para no mezclar con el personal.
    // Si falla (por ejemplo, el alcance no se concedió), se usa el principal.
    let calendarioId = "primary";
    let dedicado = false;
    try {
      calendarioId = (await crearCalendario(tokens.access_token, "JuriData")).id;
      dedicado = true;
    } catch {
      // seguimos con el calendario principal
    }

    const { error } = await crearClienteAdmin()
      .from("integraciones_google")
      .upsert({
        usuario_id: sesion.usuario.id,
        despacho_id: sesion.membresia.despacho_id,
        correo_google: correoDelIdToken(tokens.id_token),
        calendario_id: calendarioId,
        calendario_dedicado: dedicado,
        refresh_token_cifrado: cifrar(tokens.refresh_token),
        access_token_cifrado: cifrar(tokens.access_token),
        expira_en: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
        sync_token: null,
        ultimo_error: null,
        conectado_en: new Date().toISOString(),
      });
    if (error) return volver("error=servidor");
    await sincronizarUsuario(sesion.usuario.id);
    return volver("conectado=1");
  } catch {
    return volver("error=google");
  }
}
