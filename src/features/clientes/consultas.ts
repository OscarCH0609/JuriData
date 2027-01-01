import "server-only";
import { notFound } from "next/navigation";
import type { TipoIdentificacion } from "@/lib/identificacion";
import { obtenerContexto } from "@/features/cuentas/contexto";

export interface Persona {
  id: string;
  despacho_id: string;
  relacion: "cliente" | "contraparte";
  tipo: "fisica" | "juridica";
  tipo_identificacion: TipoIdentificacion | null;
  identificacion: string | null;
  nombre: string;
  telefono: string | null;
  correo: string | null;
  provincia: string | null;
  canton: string | null;
  distrito: string | null;
  direccion: string | null;
  ocupacion: string | null;
  notas: string | null;
  idioma: "es" | "en";
  creado_en: string;
}

export async function obtenerPersona(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await obtenerContexto();
  const { data } = await supabase.from("personas").select("*").eq("id", id).maybeSingle<Persona>();
  if (!data) notFound();
  return data;
}
