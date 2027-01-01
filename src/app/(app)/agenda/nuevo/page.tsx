import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { obtenerExpedientesOpcion } from "@/features/agenda/consultas";
import { FormularioEvento } from "@/features/agenda/FormularioEvento";
import { requerirModulo } from "@/features/cuentas/contexto";
import { hoyCostaRica } from "@/lib/plazos";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("agenda");
  return { title: t("nuevoEvento") };
}

export default async function PaginaNuevoEvento({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string; expediente?: string }>;
}) {
  const { fecha, expediente } = await searchParams;
  await requerirModulo("agenda");
  const t = await getTranslations("agenda");
  const expedientes = await obtenerExpedientesOpcion();
  return (
    <div className="max-w-2xl">
      <EncabezadoPagina titulo={t("nuevoEvento")} />
      <div className="mt-8">
        <FormularioEvento
          expedientes={expedientes}
          inicial={{
            titulo: "",
            tipo: "audiencia",
            fecha: /^\d{4}-\d{2}-\d{2}$/.test(fecha ?? "") ? (fecha as string) : hoyCostaRica(),
            hora_inicio: "09:00",
            hora_fin: "10:00",
            todo_el_dia: false,
            expediente_id: expediente ?? "",
            lugar: "",
            notas: "",
          }}
        />
      </div>
    </div>
  );
}
