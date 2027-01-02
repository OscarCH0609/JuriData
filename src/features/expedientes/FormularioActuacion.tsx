"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef } from "react";
import { Campo } from "@/components/ui/Campo";
import { claseBotonPrimario, claseControl } from "@/components/ui/clases";
import { Formulario } from "@/components/ui/Formulario";
import { Mensaje } from "@/components/ui/Mensaje";
import type { EstadoFormulario } from "@/features/configuracion/acciones";
import { agregarActuacion } from "./acciones";

export function FormularioActuacion({ expedienteId }: { expedienteId: string }) {
  const t = useTranslations("expedientes.bitacora");
  const tComun = useTranslations("comun");
  const formulario = useRef<HTMLFormElement>(null);
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(
    agregarActuacion,
    {},
  );

  useEffect(() => {
    if (estado.ok) formulario.current?.reset();
  }, [estado]);

  return (
    <Formulario ref={formulario} accion={accion} className="space-y-3">
      <input type="hidden" name="expediente_id" value={expedienteId} />
      <Campo id="texto-actuacion" etiqueta={t("nueva")} requerido>
        <textarea
          id="texto-actuacion"
          name="texto"
          rows={3}
          required
          maxLength={5000}
          placeholder={t("placeholder")}
          className={claseControl}
        />
      </Campo>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pendiente} className={claseBotonPrimario}>
          {t("agregar")}
        </button>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="interna" className="size-4" />
          {t("interna")}
        </label>
        {estado.error ? <Mensaje tipo="error" texto={tComun(`errores.${estado.error}`)} /> : null}
      </div>
    </Formulario>
  );
}
