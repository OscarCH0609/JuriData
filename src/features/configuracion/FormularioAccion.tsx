"use client";

import { useTranslations } from "next-intl";
import { useActionState, type ReactNode } from "react";
import { claseBotonPrimario } from "@/components/ui/clases";
import { Mensaje } from "@/components/ui/Mensaje";
import type { EstadoFormulario } from "./acciones";

/**
 * Formulario genérico de Configuración: ejecuta un server action, muestra el
 * resultado y deshabilita el botón mientras guarda.
 */
export function FormularioAccion({
  accion,
  textoBoton,
  children,
  className = "space-y-6",
}: {
  accion: (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;
  textoBoton: string;
  children: ReactNode;
  className?: string;
}) {
  const t = useTranslations("comun");
  const [estado, ejecutar, pendiente] = useActionState(accion, {});

  return (
    <form action={ejecutar} className={className}>
      {children}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pendiente} className={claseBotonPrimario}>
          {pendiente ? t("guardando") : textoBoton}
        </button>
        {estado.ok ? <Mensaje tipo="exito" texto={t("guardado")} /> : null}
        {estado.error ? <Mensaje tipo="error" texto={t(`errores.${estado.error}`)} /> : null}
      </div>
    </form>
  );
}
