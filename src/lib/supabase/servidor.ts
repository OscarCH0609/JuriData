import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { entornoSupabase } from "./entorno";

/**
 * Cliente de Supabase para Server Components, Server Actions y Route Handlers.
 * Usa la sesión del usuario (cookies), así que toda consulta pasa por RLS.
 */
export async function crearClienteServidor() {
  const almacen = await cookies();
  const { url, llave } = entornoSupabase();

  return createServerClient(url, llave, {
    cookies: {
      getAll() {
        return almacen.getAll();
      },
      setAll(cookiesParaGuardar) {
        try {
          for (const { name, value, options } of cookiesParaGuardar) {
            almacen.set(name, value, options);
          }
        } catch {
          // Los Server Components no pueden escribir cookies; el proxy ya
          // refrescó la sesión, así que se puede ignorar.
        }
      },
    },
  });
}
