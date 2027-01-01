"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef } from "react";
import { claseBotonPrimario, claseControl } from "@/components/ui/clases";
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
    <form ref={formulario} action={accion} className="space-y-3">
      <input type="hidden" name="expediente_id" value={expedienteId} />
      <label htmlFor="texto-actuacion" className="sr-only">
        {t("nueva")}
      </label>
      <textarea
        id="texto-actuacion"
        name="texto"
        rows={3}
        required
        maxLength={5000}
        placeholder={t("placeholder")}
        className={claseControl}
      />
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
    </form>
  );
}
