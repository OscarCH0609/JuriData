"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { claseBotonPrimario } from "@/components/ui/clases";
import { Formulario } from "@/components/ui/Formulario";
import { Mensaje } from "@/components/ui/Mensaje";
import type { EstadoFormulario } from "./acciones";

/**
 * Formulario genérico: ejecuta un server action, muestra el resultado y
 * deshabilita el botón mientras guarda. `limpiar` lo vacía después de guardar,
 * para los que agregan elementos a una lista.
 */
export function FormularioAccion({
  accion,
  textoBoton,
  children,
  className = "space-y-6",
  limpiar = false,
}: {
  accion: (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;
  textoBoton: string;
  children: ReactNode;
  className?: string;
  limpiar?: boolean;
}) {
  const t = useTranslations("comun");
  const formulario = useRef<HTMLFormElement>(null);
  const [estado, ejecutar, pendiente] = useActionState(accion, {});

  useEffect(() => {
    if (limpiar && estado.ok) formulario.current?.reset();
  }, [limpiar, estado]);

  return (
    <Formulario ref={formulario} accion={ejecutar} className={className}>
      {children}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pendiente} className={claseBotonPrimario}>
          {pendiente ? t("guardando") : textoBoton}
        </button>
        {estado.ok ? <Mensaje tipo="exito" texto={t("guardado")} /> : null}
        {estado.error ? <Mensaje tipo="error" texto={t(`errores.${estado.error}`)} /> : null}
      </div>
    </Formulario>
  );
}
