import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { requerirModulo } from "@/features/cuentas/contexto";
import { obtenerAreas } from "@/features/procesos/consultas";
import { EditorPlantilla } from "@/features/procesos/EditorPlantilla";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("procesos");
  return { title: t("nueva") };
}

export default async function PaginaNuevaPlantilla() {
  await requerirModulo("procesos");
  const t = await getTranslations("procesos");
  const areas = await obtenerAreas();
  return (
    <div className="max-w-3xl">
      <EncabezadoPagina titulo={t("nueva")} descripcion={t("nuevaAyuda")} />
      <div className="mt-8">
        <EditorPlantilla
          areas={areas}
          inicial={{
            nombre: "",
            descripcion: "",
            area_id: "",
            honorarios_sugeridos: "",
            etapas: [
              { nombre: "", descripcion: "", plazo_dias: "", dias_habiles: true, tareas: "" },
            ],
            campos: [],
          }}
        />
      </div>
    </div>
  );
}
