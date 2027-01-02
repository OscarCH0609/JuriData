import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { claseControl } from "@/components/ui/clases";
import { Campo } from "@/components/ui/Campo";
import { guardarPerfil } from "@/features/configuracion/acciones";
import { FormularioAccion } from "@/features/configuracion/FormularioAccion";
import { obtenerContexto } from "@/features/cuentas/contexto";
import { FormularioContrasena } from "@/features/cuentas/FormulariosAcceso";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("configuracion.secciones");
  return { title: t("perfil") };
}

export default async function PaginaPerfil() {
  const t = await getTranslations("configuracion.perfil");
  const tAcceso = await getTranslations("cuentas.acceso");
  const { perfil } = await obtenerContexto();

  return (
    <>
      <FormularioAccion accion={guardarPerfil} textoBoton={t("guardar")}>
        <Campo id="correo" etiqueta={t("correo")} ayuda={t("correoAyuda")}>
          <input
            id="correo"
            value={perfil.correo}
            readOnly
            className={`${claseControl} bg-fondo`}
          />
        </Campo>
        <Campo requerido id="nombre" etiqueta={t("nombre")}>
          <input
            id="nombre"
            name="nombre"
            required
            maxLength={200}
            defaultValue={perfil.nombre}
            className={claseControl}
          />
        </Campo>
        <Campo id="carne_abogado" etiqueta={t("carne")} ayuda={t("carneAyuda")}>
          <input
            id="carne_abogado"
            name="carne_abogado"
            maxLength={20}
            inputMode="numeric"
            defaultValue={perfil.carne_abogado ?? ""}
            className={`${claseControl} max-w-xs`}
          />
        </Campo>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="es_notario"
            defaultChecked={perfil.es_notario}
            className="mt-1 size-4"
          />
          <span>
            <span className="font-semibold">{t("notario")}</span>
            <span className="text-tenue block text-sm">{t("notarioAyuda")}</span>
          </span>
        </label>
      </FormularioAccion>
      <section id="contrasena" className="tarjeta mt-5">
        <h2 className="text-lg font-semibold">{tAcceso("tituloContrasena")}</h2>
        <p className="text-tenue mt-2 max-w-prose">{tAcceso("descripcionContrasena")}</p>
        <div className="mt-6">
          <FormularioContrasena />
        </div>
      </section>
    </>
  );
}
