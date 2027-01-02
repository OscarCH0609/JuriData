"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { EnlaceVolver } from "@/components/ui/EnlaceVolver";
import { rutaAnterior } from "./rutaAnterior";

/** Flecha de retroceso de las pantallas del despacho. */
export function Volver({ modulos }: { modulos: string[] }) {
  const t = useTranslations("navegacion.volver");
  const anterior = rutaAnterior(usePathname(), {
    modulos,
    anio: useSearchParams().get("anio"),
  });
  if (!anterior) return null;
  return (
    <div className="mb-4">
      <EnlaceVolver href={anterior.ruta} texto={t(anterior.clave)} />
    </div>
  );
}
