import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { entornoSupabase } from "./entorno";

/** Rutas que no requieren sesión. */
// Las rutas /api validan la sesión o su propio secreto y responden JSON, sin redirigir.
const RUTAS_PUBLICAS = [
  "/ingresar",
  "/registro",
  "/recuperar",
  "/auth",
  "/api",
  "/diseno",
  "/privacidad",
  "/terminos",
];

export function esRutaPublica(ruta: string) {
  return RUTAS_PUBLICAS.some((r) => ruta === r || ruta.startsWith(`${r}/`));
}

/**
 * Refresca la sesión de Supabase en cada navegación y redirige a /ingresar
 * cuando una ruta protegida se pide sin sesión.
 */
export async function actualizarSesion(request: NextRequest) {
  let respuesta = NextResponse.next({ request });
  const { url, llave } = entornoSupabase();

  const supabase = createServerClient(url, llave, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesParaGuardar, encabezados) {
        for (const { name, value } of cookiesParaGuardar) request.cookies.set(name, value);
        respuesta = NextResponse.next({ request });
        for (const { name, value, options } of cookiesParaGuardar) {
          respuesta.cookies.set(name, value, options);
        }
        for (const [clave, valor] of Object.entries(encabezados ?? {})) {
          respuesta.headers.set(clave, valor);
        }
      },
    },
  });

  // getClaims valida el JWT; no confiar en getSession() del lado del servidor.
  const { data } = await supabase.auth.getClaims();
  const autenticado = Boolean(data?.claims?.sub);
  const ruta = request.nextUrl.pathname;

  if (!autenticado && !esRutaPublica(ruta)) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/ingresar";
    destino.search = "";
    if (ruta !== "/") destino.searchParams.set("siguiente", ruta);
    return NextResponse.redirect(destino);
  }

  return respuesta;
}
