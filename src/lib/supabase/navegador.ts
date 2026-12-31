import { createBrowserClient } from "@supabase/ssr";
import { entornoSupabase } from "./entorno";

/** Cliente de Supabase para componentes de cliente. */
export function crearClienteNavegador() {
  const { url, llave } = entornoSupabase();
  return createBrowserClient(url, llave);
}
