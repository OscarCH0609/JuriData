import type { ReactNode } from "react";

/** Encabezado de cada pantalla: título, descripción y acciones. */
export function EncabezadoPagina({
  titulo,
  descripcion,
  acciones,
}: {
  titulo: string;
  descripcion?: string;
  acciones?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-balance break-words hyphens-auto">
          {titulo}
        </h1>
        {descripcion ? <p className="text-tenue mt-1.5 max-w-prose">{descripcion}</p> : null}
      </div>
      {acciones ? <div className="flex flex-wrap gap-3">{acciones}</div> : null}
    </header>
  );
}
