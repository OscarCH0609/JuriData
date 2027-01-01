"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { COOKIE_IDIOMA, IDIOMAS } from "@/i18n/config";
import { crearClienteServidor } from "@/lib/supabase/servidor";

const esquemaIdioma = z.enum(IDIOMAS);

const UN_ANIO_EN_SEGUNDOS = 60 * 60 * 24 * 365;

/**
 * Guarda el idioma elegido en el perfil (para que lo siga a cualquier
 * dispositivo) y en la cookie NEXT_LOCALE. Al cambiar una cookie dentro de un
 * server action, Next.js vuelve a renderizar la ruta actual en el servidor, así
 * que la interfaz cambia de idioma sin recargar la página ni cerrar sesión.
 */
export async function cambiarIdioma(valor: unknown): Promise<void> {
  // Se valida en el servidor aunque el cliente solo ofrezca "es" y "en".
  const idioma = esquemaIdioma.parse(valor);

  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    await supabase.from("perfiles").update({ idioma }).eq("id", user.id);
  }

  (await cookies()).set(COOKIE_IDIOMA, idioma, {
    path: "/",
    maxAge: UN_ANIO_EN_SEGUNDOS,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
  });
}
