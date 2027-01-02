"use client";

import type { ReactNode } from "react";
import { claseAyuda, claseError, claseEtiqueta } from "./clases";
import { useErrorDeCampo } from "./Formulario";

const ASTERISCO = "*";

/**
 * Etiqueta + control + ayuda + error, con los ids enlazados para lectores de
 * pantalla. `requerido` agrega el asterisco; el control lleva además `required`,
 * que es lo que de verdad se valida (`tests/obligatorios.test.ts` exige ambos).
 */
export function Campo({
  id,
  etiqueta,
  ayuda,
  error: errorPropio,
  requerido,
  children,
}: {
  id: string;
  etiqueta: string;
  ayuda?: string;
  error?: string;
  requerido?: boolean;
  children: ReactNode;
}) {
  const errorFormulario = useErrorDeCampo(id);
  const error = errorPropio ?? errorFormulario;
  return (
    <div>
      <label htmlFor={id} className={claseEtiqueta}>
        {etiqueta}
        {requerido ? (
          <span className="text-peligro ml-1" aria-hidden="true">
            {ASTERISCO}
          </span>
        ) : null}
      </label>
      <div className="mt-1">{children}</div>
      {ayuda && !error ? (
        <p id={`${id}-ayuda`} className={claseAyuda}>
          {ayuda}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className={claseError} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
