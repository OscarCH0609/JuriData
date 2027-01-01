import { entornoSupabase } from "@/lib/supabase/entorno";

/**
 * Dice si el proyecto de Supabase tiene activo el ingreso con Google, para no
 * ofrecer un botón que solo llevaría a un error. Si la consulta falla, lo
 * muestra: es preferible a esconder un ingreso que sí funciona.
 */
export async function googleDisponible(): Promise<boolean> {
  try {
    const { url, llave } = entornoSupabase();
    const respuesta = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: llave },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(3000),
    });
    if (!respuesta.ok) return true;
    const ajustes = (await respuesta.json()) as { external?: { google?: boolean } };
    return ajustes.external?.google !== false;
  } catch {
    return true;
  }
}
