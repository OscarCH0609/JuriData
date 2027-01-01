import { NextResponse, type NextRequest } from "next/server";
import { crearClienteServidor } from "@/lib/supabase/servidor";

/** Cierra la sesión. Solo POST, para que un enlace externo no pueda cerrarla. */
export async function POST(request: NextRequest) {
  const supabase = await crearClienteServidor();
  await supabase.auth.signOut();
  return NextResponse.redirect(`${request.nextUrl.origin}/ingresar`, { status: 303 });
}
