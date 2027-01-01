import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { IdModulo } from "@/features/modulos/modulos";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import type { Despacho, Membresia, Perfil } from "@/lib/tipos";

/**
 * Sesión actual: usuario, perfil y (si ya tiene) su despacho activo.
 * `cache` evita repetir las consultas dentro de un mismo render.
 */
export const obtenerSesion = cache(async () => {
  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/ingresar");

  const [{ data: perfil }, { data: membresia }] = await Promise.all([
    supabase.from("perfiles").select("*").eq("id", user.id).single<Perfil>(),
    supabase
      .from("miembros_despacho")
      .select("*, despacho:despachos(*)")
      .eq("usuario_id", user.id)
      .eq("activo", true)
      .in("rol", ["abogado", "asistente"])
      .order("creado_en")
      .limit(1)
      .maybeSingle<Membresia & { despacho: Despacho }>(),
  ]);

  if (!perfil) redirect("/ingresar");
  return { supabase, usuario: user, perfil, membresia };
});

/** Sesión con despacho obligatorio: si no tiene, va al asistente de bienvenida. */
export async function obtenerContexto() {
  const sesion = await obtenerSesion();
  if (!sesion.membresia) redirect("/bienvenida");
  const { membresia } = sesion;
  return {
    ...sesion,
    membresia,
    despacho: membresia.despacho,
    despachoId: membresia.despacho_id,
    esAdmin: membresia.es_admin,
  };
}

export function puedeVer(membresia: Pick<Membresia, "es_admin" | "permisos">, modulo: IdModulo) {
  if (membresia.es_admin) return true;
  if (modulo === "configuracion") return true; // preferencias y perfil propios
  return membresia.permisos.includes(modulo);
}

/** Corta el render con 404 si el usuario no tiene acceso al módulo. */
export async function requerirModulo(modulo: IdModulo) {
  const contexto = await obtenerContexto();
  if (!puedeVer(contexto.membresia, modulo)) notFound();
  return contexto;
}

/** Solo para administradores del despacho. */
export async function requerirAdmin() {
  const contexto = await obtenerContexto();
  if (!contexto.esAdmin) notFound();
  return contexto;
}
