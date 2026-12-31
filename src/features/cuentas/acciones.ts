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

// ---------------------------------------------------------------------------
// Correo y contraseña
// ---------------------------------------------------------------------------

/**
 * Contraseña: mínimo 10 caracteres (recomendación de NIST SP 800-63B para
 * contraseñas elegidas por la persona) y máximo 72, el límite de bcrypt que usa
 * Supabase Auth: más allá de 72 bytes el resto se ignora sin avisar.
 */
const esquemaContrasena = z.string().min(10).max(72);

export type EstadoIngreso = { error?: "datos" | "credenciales" | "sinConfirmar" | "servidor" };

/** Copia el idioma del perfil a la cookie, igual que el callback de Google. */
async function fijarIdiomaDelPerfil(usuarioId: string) {
  const supabase = await crearClienteServidor();
  const { data: perfil } = await supabase
    .from("perfiles")
    .select("idioma")
    .eq("id", usuarioId)
    .single<{ idioma: string }>();
  if (!perfil?.idioma) return;
  (await cookies()).set(COOKIE_IDIOMA, perfil.idioma, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
  });
}

export async function ingresarConContrasena(
  _previo: EstadoIngreso,
  formData: FormData,
): Promise<EstadoIngreso> {
  const datos = z
    .object({ correo: z.email(), contrasena: z.string().min(1).max(72) })
    .safeParse({ correo: formData.get("correo"), contrasena: formData.get("contrasena") });
  if (!datos.success) return { error: "datos" };

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: datos.data.correo,
    password: datos.data.contrasena,
  });
  // Mismo mensaje para correo inexistente y contraseña incorrecta: no revela
  // qué correos tienen cuenta.
  if (error)
    return { error: error.code === "email_not_confirmed" ? "sinConfirmar" : "credenciales" };

  await supabase.rpc("aceptar_invitaciones_pendientes");
  await fijarIdiomaDelPerfil(data.user.id);
  redirect(rutaSegura(formData.get("siguiente")));
}

export type EstadoRegistro = {
  estado?: "confirmar" | "yaExiste";
  error?: "datos" | "contrasena" | "servidor";
};

/**
 * Crea una cuenta con correo y contraseña. Supabase envía un correo de
 * confirmación: hasta confirmarlo no hay sesión ni se aceptan invitaciones,
 * para que nadie pueda reclamar la invitación de otra persona con su correo.
 */
export async function registrarConContrasena(
  _previo: EstadoRegistro,
  formData: FormData,
): Promise<EstadoRegistro> {
  const datos = z
    .object({
      nombre: z.string().trim().min(2).max(200),
      correo: z.email(),
      contrasena: z.string(),
    })
    .safeParse({
      nombre: formData.get("nombre"),
      correo: formData.get("correo"),
      contrasena: formData.get("contrasena"),
    });
  if (!datos.success) return { error: "datos" };
  if (!esquemaContrasena.safeParse(datos.data.contrasena).success) return { error: "contrasena" };

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.signUp({
    email: datos.data.correo,
    password: datos.data.contrasena,
    options: {
      emailRedirectTo: `${await origen()}/auth/callback`,
      data: { full_name: datos.data.nombre, idioma: await idiomaActual() },
    },
  });
  if (error) return { error: error.code === "weak_password" ? "contrasena" : "servidor" };
  // Si el proyecto no exige confirmación (solo en local), ya hay sesión.
  if (data.session) redirect("/escritorio");
  // Supabase no da error si el correo ya tiene cuenta confirmada: devuelve un
  // usuario sin identidades y no envía correo. Sin este aviso, la persona
  // esperaría un correo de confirmación que nunca llega.
  if (data.user && data.user.identities?.length === 0) return { estado: "yaExiste" };
  return { estado: "confirmar" };
}

export type EstadoRecuperar = { estado?: "enviado"; error?: "datos" | "limite" };

/** Envía el enlace para elegir una contraseña nueva. */
export async function solicitarRecuperacion(
  _previo: EstadoRecuperar,
  formData: FormData,
): Promise<EstadoRecuperar> {
  const correo = z.email().safeParse(formData.get("correo"));
  if (!correo.success) return { error: "datos" };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.resetPasswordForEmail(correo.data, {
    redirectTo: `${await origen()}/auth/callback?siguiente=/configuracion/perfil`,
  });
  // El límite de envíos es del proyecto, no de la cuenta: avisarlo no revela nada.
  if (error?.code === "over_email_send_rate_limit") return { error: "limite" };
  // En cualquier otro caso, la misma respuesta exista o no la cuenta.
  return { estado: "enviado" };
}

export type EstadoContrasena = { ok?: boolean; error?: "contrasena" | "distintas" | "servidor" };

/** Elige o cambia la contraseña de la cuenta con sesión iniciada. */
export async function cambiarContrasena(
  _previo: EstadoContrasena,
  formData: FormData,
): Promise<EstadoContrasena> {
  const contrasena = formData.get("contrasena");
  if (!esquemaContrasena.safeParse(contrasena).success) return { error: "contrasena" };
  if (contrasena !== formData.get("confirmacion")) return { error: "distintas" };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.updateUser({ password: contrasena as string });
  if (error) return { error: error.code === "weak_password" ? "contrasena" : "servidor" };
  return { ok: true };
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
