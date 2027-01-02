"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState } from "react";
import { claseBotonPrimario, claseControl } from "@/components/ui/clases";
import { Campo } from "@/components/ui/Campo";
import { Formulario } from "@/components/ui/Formulario";
import { Mensaje } from "@/components/ui/Mensaje";
import { crearDespacho, type EstadoBienvenida } from "./acciones";

export function FormularioBienvenida() {
  const t = useTranslations("cuentas.bienvenida");
  const tIdioma = useTranslations("idioma.nombre");
  const idioma = useLocale();
  const [estado, accion, pendiente] = useActionState<EstadoBienvenida, FormData>(crearDespacho, {});

  return (
    <Formulario accion={accion} className="mt-8 space-y-6">
      <Campo
        requerido
        id="nombre"
        etiqueta={t("nombreDespacho")}
        ayuda={t("nombreAyuda")}
        error={estado.error === "nombre" ? t("errorNombre") : undefined}
      >
        <input
          id="nombre"
          name="nombre"
          required
          minLength={2}
          maxLength={200}
          aria-invalid={estado.error === "nombre"}
          className={claseControl}
        />
      </Campo>
      <Campo id="idioma" etiqueta={t("idiomaPlantillas")} ayuda={t("idiomaAyuda")}>
        <select id="idioma" name="idioma" defaultValue={idioma} className={claseControl}>
          <option value="es">{tIdioma("es")}</option>
          <option value="en">{tIdioma("en")}</option>
        </select>
      </Campo>
      <button type="submit" disabled={pendiente} className={claseBotonPrimario}>
        {t("crear")}
      </button>
      {estado.error === "servidor" ? <Mensaje tipo="error" texto={t("errorServidor")} /> : null}
    </Formulario>
  );
}
