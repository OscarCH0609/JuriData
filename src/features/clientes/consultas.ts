import "server-only";
import { notFound } from "next/navigation";
import type { EstadoCivil } from "@/lib/estadoCivil";
import type { TipoIdentificacion } from "@/lib/identificacion";
import { obtenerContexto } from "@/features/cuentas/contexto";
import { CUBETA_FOTOS, tipoDeFoto, type Foto } from "./fotos";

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
  estado_civil: EstadoCivil | null;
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

/** Los enlaces firmados vencen a la hora: nadie puede reutilizarlos después. */
const SEGUNDOS_DE_ENLACE = 60 * 60;

export async function obtenerFotos(despachoId: string, personaId: string): Promise<Foto[]> {
  const { supabase } = await obtenerContexto();
  const cubeta = supabase.storage.from(CUBETA_FOTOS);
  const carpeta = `${despachoId}/${personaId}`;
  const { data: archivos } = await cubeta.list(carpeta, {
    limit: 50,
    sortBy: { column: "created_at", order: "asc" },
  });
  if (!archivos?.length) return [];
  const { data } = await cubeta.createSignedUrls(
    archivos.map((a) => `${carpeta}/${a.name}`),
    SEGUNDOS_DE_ENLACE,
  );
  return (data ?? []).flatMap(({ path, signedUrl }) =>
    path && signedUrl
      ? [{ ruta: path, tipo: tipoDeFoto(path.split("/").at(-1)!), url: signedUrl }]
      : [],
  );
}
