import type { ReactNode } from "react";

/** Estado vacío de una lista. */
export function Vacio({ texto, accion }: { texto: string; accion?: ReactNode }) {
  return (
    <div className="tarjeta text-tenue mt-6 flex min-h-40 flex-col items-center justify-center text-center">
      <p>{texto}</p>
      {accion ? <div className="mt-4">{accion}</div> : null}
    </div>
  );
}
