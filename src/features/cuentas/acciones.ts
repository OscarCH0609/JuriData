"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { COOKIE_IDIOMA, resolverIdioma } from "@/i18n/config";
import { crearClienteServidor } from "@/lib/supabase/servidor";

async function origen() {
  const h = await headers();
  return (
    process.env.NEXT_PUBLIC_SITE_URL ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`
  );
}

function rutaSegura(siguiente: unknown) {
  // Solo rutas internas: evita redirecciones abiertas a otros sitios.
  return typeof siguiente === "string" && /^\/(?!\/)/.test(siguiente) ? siguiente : "/escritorio";
}

async function idiomaActual() {
  const [c, h] = await Promise.all([cookies(), headers()]);
  return resolverIdioma({
    cookie: c.get(COOKIE_IDIOMA)?.value,
    acceptLanguage: h.get("accept-language"),
  });
}

/** Inicia el flujo OAuth con Google. */
export async function ingresarConGoogle(formData: FormData) {
  const supabase = await crearClienteServidor();
  const siguiente = rutaSegura(formData.get("siguiente"));
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${await origen()}/auth/callback?siguiente=${encodeURIComponent(siguiente)}`,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) redirect("/ingresar?error=google");
  redirect(data.url);
}

export type EstadoCorreo = { estado: "inicial" | "enviado" | "error" };

/**
 * Enlace mágico por correo. SOLO en desarrollo, para probar sin credenciales de
 * Google (los correos llegan a Mailpit en http://127.0.0.1:54324).
 */
export async function ingresarConCorreo(
  _previo: EstadoCorreo,
  formData: FormData,
): Promise<EstadoCorreo> {
  if (process.env.NODE_ENV === "production") return { estado: "error" };
  const correo = z.email().safeParse(formData.get("correo"));
  if (!correo.success) return { estado: "error" };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.signInWithOtp({
    email: correo.data,
    options: {
      emailRedirectTo: `${await origen()}/auth/callback`,
      data: { idioma: await idiomaActual() },
    },
  });
  return { estado: error ? "error" : "enviado" };
}

/** Crea el despacho desde el asistente de bienvenida. */
export type EstadoBienvenida = { error?: "nombre" | "servidor" };

export async function crearDespacho(
  _previo: EstadoBienvenida,
  formData: FormData,
): Promise<EstadoBienvenida> {
  const esquema = z.object({
    nombre: z.string().trim().min(2).max(200),
    idioma: z.enum(["es", "en"]),
  });
  const datos = esquema.safeParse({
    nombre: formData.get("nombre"),
    idioma: formData.get("idioma"),
  });
  if (!datos.success) return { error: "nombre" };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("crear_despacho", {
    p_nombre: datos.data.nombre,
    p_idioma: datos.data.idioma,
  });
  if (error) return { error: "servidor" };
  redirect("/escritorio");
}
