import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { claseControl } from "@/components/ui/clases";
import { Campo } from "@/components/ui/Campo";
import { guardarPreferencias } from "@/features/configuracion/acciones";
import { FormularioAccion } from "@/features/configuracion/FormularioAccion";
import { obtenerContexto } from "@/features/cuentas/contexto";
import { SelectorIdioma } from "@/features/idioma/SelectorIdioma";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("configuracion.secciones");
  return { title: t("preferencias") };
}

export default async function PaginaPreferencias() {
  const t = await getTranslations("configuracion.preferencias");
  const { perfil } = await obtenerContexto();

  return (
    <div className="space-y-10">
      <section aria-labelledby="idioma-titulo">
        <h2 id="idioma-titulo" className="font-serif text-2xl font-medium">
          {t("idioma")}
        </h2>
        <p className="text-sepia mt-1">{t("idiomaAyuda")}</p>
        <div className="mt-4">
          <SelectorIdioma />
        </div>
      </section>

      <section aria-labelledby="formato-titulo" className="border-regla border-t pt-8">
        <h2 id="formato-titulo" className="font-serif text-2xl font-medium">
          {t("formatoHora")}
        </h2>
        <FormularioAccion
          accion={guardarPreferencias}
          textoBoton={t("guardar")}
          className="mt-4 space-y-6"
        >
          <Campo id="formato_hora" etiqueta={t("formatoHora")}>
            <select
              id="formato_hora"
              name="formato_hora"
              defaultValue={perfil.formato_hora}
              className={`${claseControl} max-w-xs`}
            >
              <option value="12h">{t("hora12")}</option>
              <option value="24h">{t("hora24")}</option>
            </select>
          </Campo>
          <p className="text-sepia text-sm">{t("tema")}</p>
        </FormularioAccion>
      </section>
    </div>
  );
}
