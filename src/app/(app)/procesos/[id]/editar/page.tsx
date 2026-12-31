import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { requerirModulo } from "@/features/cuentas/contexto";
import { aEntrada, obtenerAreas, obtenerPlantilla } from "@/features/procesos/consultas";
import { EditorPlantilla } from "@/features/procesos/EditorPlantilla";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("procesos");
  return { title: t("editar") };
}

export default async function PaginaEditarPlantilla({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requerirModulo("procesos");
  const [plantilla, areas] = await Promise.all([obtenerPlantilla(id), obtenerAreas()]);
  const t = await getTranslations("procesos");
  return (
    <div className="max-w-3xl">
      <EncabezadoPagina titulo={t("editarNombre", { nombre: plantilla.nombre })} />
      <div className="mt-8">
        <EditorPlantilla
          areas={areas}
          familiaId={plantilla.familia_id}
          inicial={aEntrada(plantilla)}
        />
      </div>
    </div>
  );
}
