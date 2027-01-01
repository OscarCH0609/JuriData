import type { ReactNode } from "react";
import { claseAyuda, claseError, claseEtiqueta } from "./clases";

/** Etiqueta + control + ayuda + error, con los ids enlazados para lectores de pantalla. */
export function Campo({
  id,
  etiqueta,
  ayuda,
  error,
  children,
}: {
  id: string;
  etiqueta: string;
  ayuda?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className={claseEtiqueta}>
        {etiqueta}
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
