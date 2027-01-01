import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_IDIOMA } from "@/i18n/config";
import { crearClienteServidor } from "@/lib/supabase/servidor";

const UN_ANIO = 60 * 60 * 24 * 365;

/** Destino del login con Google o del enlace mágico: canjea el código por una sesión. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const codigo = searchParams.get("code");
  const siguienteCrudo = searchParams.get("siguiente") ?? "/escritorio";
  const siguiente = /^\/(?!\/)/.test(siguienteCrudo) ? siguienteCrudo : "/escritorio";

  const supabase = await crearClienteServidor();

  // Los enlaces del correo sirven una sola vez. Si se abre dos veces (doble clic
  // o un antivirus que lo revisa), la segunda falla aunque la primera ya haya
  // iniciado la sesión: en ese caso se sigue adelante en lugar de dar error.
  const sinCodigo = async () => {
    const { data } = await supabase.auth.getUser();
    return NextResponse.redirect(
      data.user ? `${origin}${siguiente}` : `${origin}/ingresar?error=codigo`,
    );
  };
  if (!codigo) return sinCodigo();

  const { data, error } = await supabase.auth.exchangeCodeForSession(codigo);
  if (error || !data.user) return sinCodigo();

  // Une al usuario a los despachos que lo invitaron (si ya tenía cuenta).
  await supabase.rpc("aceptar_invitaciones_pendientes");

  // El idioma guardado en el perfil manda sobre la cookie y el navegador.
  const { data: perfil } = await supabase
    .from("perfiles")
    .select("idioma")
    .eq("id", data.user.id)
    .single<{ idioma: string }>();

  const respuesta = NextResponse.redirect(`${origin}${siguiente}`);
  if (perfil?.idioma) {
    respuesta.cookies.set(COOKIE_IDIOMA, perfil.idioma, {
      path: "/",
      maxAge: UN_ANIO,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
    });
  }
  return respuesta;
}
