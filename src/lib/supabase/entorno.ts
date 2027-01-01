/**
 * Variables públicas de Supabase. Se leen de forma perezosa para que el build
 * no falle en CI cuando todavía no están definidas.
 */
export function entornoSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !llave) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Ver .env.example.",
    );
  }
  return { url, llave };
}
