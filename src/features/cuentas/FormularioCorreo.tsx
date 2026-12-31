"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { claseBotonSecundario, claseControl } from "@/components/ui/clases";
import { Campo } from "@/components/ui/Campo";
import { Mensaje } from "@/components/ui/Mensaje";
import { ingresarConCorreo, type EstadoCorreo } from "./acciones";

/** Login por enlace mágico, visible solo en desarrollo. */
export function FormularioCorreo() {
  const t = useTranslations("cuentas.ingresar");
  const [estado, accion, pendiente] = useActionState<EstadoCorreo, FormData>(ingresarConCorreo, {
    estado: "inicial",
  });

  return (
    <form action={accion} className="border-regla mt-10 space-y-4 border-t pt-6">
      <p className="text-sepia text-sm">{t("soloDesarrollo")}</p>
      <Campo id="correo" etiqueta={t("correo")}>
        <input
          id="correo"
          name="correo"
          type="email"
          required
          autoComplete="email"
          className={claseControl}
        />
      </Campo>
      <button type="submit" disabled={pendiente} className={claseBotonSecundario}>
        {t("enviarEnlace")}
      </button>
      {estado.estado === "enviado" ? <Mensaje tipo="exito" texto={t("enlaceEnviado")} /> : null}
      {estado.estado === "error" ? <Mensaje tipo="error" texto={t("errorCorreo")} /> : null}
    </form>
  );
}
