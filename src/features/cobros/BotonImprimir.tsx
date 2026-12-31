"use client";

import { claseBotonPrimario } from "@/components/ui/clases";

export function BotonImprimir({ texto }: { texto: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={`${claseBotonPrimario} print:hidden`}
    >
      {texto}
    </button>
  );
}
