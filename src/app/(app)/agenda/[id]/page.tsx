import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { claseBotonPeligro, claseEnlace } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { eliminarEvento } from "@/features/agenda/acciones";
import { obtenerExpedientesOpcion } from "@/features/agenda/consultas";
import { fechaLocal, horaLocal } from "@/features/agenda/fechas";
import { FormularioEvento } from "@/features/agenda/FormularioEvento";
import { requerirModulo } from "@/features/cuentas/contexto";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("agenda");
  return { title: t("editarEvento") };
}

export default async function PaginaEvento({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await requerirModulo("agenda");
  const t = await getTranslations("agenda");
  const { data: e } = await supabase.from("eventos").select("*").eq("id", id).maybeSingle<{
    id: string;
    titulo: string;
    tipo: string;
    inicio: string;
    fin: string;
    todo_el_dia: boolean;
    expediente_id: string | null;
    etapa_id: string | null;
    lugar: string | null;
    notas: string | null;
  }>();
  if (!e) notFound();
  const expedientes = await obtenerExpedientesOpcion();

  return (
    <div className="max-w-2xl">
      <EncabezadoPagina titulo={t("editarEvento")} />
      {e.etapa_id && e.expediente_id ? (
        <p className="text-sepia mt-4">
          {t("eventoDeEtapa")}
          <Link href={`/expedientes/${e.expediente_id}`} className={`${claseEnlace} ml-1`}>
            {t("verExpediente")}
          </Link>
        </p>
      ) : null}
      <div className="mt-8">
        <FormularioEvento
          expedientes={expedientes}
          inicial={{
            id: e.id,
            titulo: e.titulo,
            tipo: e.tipo,
            fecha: fechaLocal(e.inicio),
            hora_inicio: e.todo_el_dia ? "" : horaLocal(e.inicio),
            hora_fin: e.todo_el_dia ? "" : horaLocal(e.fin),
            todo_el_dia: e.todo_el_dia,
            expediente_id: e.expediente_id ?? "",
            lugar: e.lugar ?? "",
            notas: e.notas ?? "",
          }}
        />
      </div>
      <form action={eliminarEvento} className="border-regla mt-10 border-t pt-6">
        <input type="hidden" name="id" value={e.id} />
        <button type="submit" className={claseBotonPeligro}>
          {t("eliminarEvento")}
        </button>
      </form>
    </div>
  );
}
