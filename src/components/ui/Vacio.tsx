import type { ReactNode } from "react";

/** Estado vacío de una lista. */
export function Vacio({ texto, accion }: { texto: string; accion?: ReactNode }) {
  return (
    <div className="border-regla text-sepia mt-6 border-t border-b py-10">
      <p>{texto}</p>
      {accion ? <div className="mt-4">{accion}</div> : null}
    </div>
  );
}
