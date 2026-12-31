import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Cliente con la service_role key: SALTA el RLS. Solo para tareas del servidor
 * que no tienen un usuario detrás (recordatorios programados). Nunca se importa
 * desde un componente de cliente: "server-only" hace fallar el build si pasa.
 */
export function crearClienteAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !llave)
    throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.");
  return createClient(url, llave, { auth: { persistSession: false, autoRefreshToken: false } });
}
