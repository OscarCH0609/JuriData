import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { calendarConfigurado, urlAutorizacion } from "@/features/google/api";
import { obtenerSesion } from "@/features/cuentas/contexto";

/**
 * Inicia el permiso de Google Calendar. Es un consentimiento aparte del login:
 * quien solo quiere entrar con Google no tiene que dar acceso a su calendario.
 * El parámetro state se guarda en una cookie httpOnly para evitar CSRF.
 */
export async function GET(request: Request) {
  const sesion = await obtenerSesion();
  const origen = new URL(request.url).origin;
  if (!sesion?.membresia) return NextResponse.redirect(new URL("/ingresar", origen));
  if (!calendarConfigurado())
    return NextResponse.redirect(
      new URL("/configuracion/integraciones?error=configuracion", origen),
    );

  const estado = randomBytes(24).toString("base64url");
  (await cookies()).set("google_oauth_state", estado, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/google/calendar",
    maxAge: 600,
  });
  return NextResponse.redirect(urlAutorizacion(estado, sesion.perfil?.correo ?? undefined));
}
