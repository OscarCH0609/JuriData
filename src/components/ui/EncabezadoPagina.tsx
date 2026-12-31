import type { ReactNode } from "react";

/** Encabezado editorial de cada pantalla: título en Spectral, descripción y acciones. */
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
    <header className="border-regla flex flex-wrap items-end justify-between gap-4 border-b pb-6">
      <div>
        <h1 className="font-serif text-3xl leading-tight font-medium text-balance break-words hyphens-auto sm:text-4xl">
          {titulo}
        </h1>
        {descripcion ? <p className="text-sepia mt-3 max-w-prose text-lg">{descripcion}</p> : null}
      </div>
      {acciones ? <div className="flex flex-wrap gap-3">{acciones}</div> : null}
    </header>
  );
}
