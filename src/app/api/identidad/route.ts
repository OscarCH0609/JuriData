import { NextResponse, type NextRequest } from "next/server";
import { consultarIdentidad } from "@/features/identidad/proveedores";
import { crearClienteServidor } from "@/lib/supabase/servidor";

/**
 * GET /api/identidad?numero=112340567 → { nombre, tipo, fuente } o 404.
 * Solo para usuarios con sesión: evita que la app sirva de proxy público.
 * No se registra el número consultado (es dato personal).
 */
export async function GET(request: NextRequest) {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return NextResponse.json({ error: "no autenticado" }, { status: 401 });

  const numero = request.nextUrl.searchParams.get("numero") ?? "";
  if (!/^[0-9-\s]{9,16}$/.test(numero)) {
    return NextResponse.json({ error: "formato" }, { status: 400 });
  }

  const resultado = await consultarIdentidad(numero);
  if (!resultado) return NextResponse.json({ error: "no encontrado" }, { status: 404 });
  return NextResponse.json(resultado, { headers: { "Cache-Control": "private, max-age=3600" } });
}
