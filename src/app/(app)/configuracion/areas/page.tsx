import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { claseBotonSecundario, claseControl } from "@/components/ui/clases";
import { Campo } from "@/components/ui/Campo";
import { FormularioAccion } from "@/features/configuracion/FormularioAccion";
import { requerirAdmin } from "@/features/cuentas/contexto";
import { alternarArea, crearArea } from "@/features/procesos/acciones";
import { obtenerAreas } from "@/features/procesos/consultas";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("configuracion.secciones");
  return { title: t("areas") };
}

export default async function PaginaAreas() {
  await requerirAdmin();
  const t = await getTranslations("configuracion.areas");
  const areas = await obtenerAreas(false);

  return (
    <div className="space-y-8">
      <p className="text-sepia">{t("ayuda")}</p>
      <ul className="divide-regla border-regla divide-y border-t border-b">
        {areas.map((a) => (
          <li key={a.id} className="flex items-center justify-between gap-4 py-3">
            <span className={a.activa ? "" : "text-sepia line-through"}>{a.nombre}</span>
            <form action={alternarArea}>
              <input type="hidden" name="id" value={a.id} />
              <input type="hidden" name="activa" value={a.activa ? "0" : "1"} />
              <button type="submit" className={claseBotonSecundario}>
                {a.activa ? t("ocultar") : t("mostrar")}
              </button>
            </form>
          </li>
        ))}
      </ul>
      <FormularioAccion accion={crearArea} textoBoton={t("agregar")} className="space-y-4">
        <Campo id="nombre-area" etiqueta={t("nueva")}>
          <input
            id="nombre-area"
            name="nombre"
            required
            maxLength={100}
            className={`${claseControl} max-w-md`}
          />
        </Campo>
      </FormularioAccion>
    </div>
  );
}
