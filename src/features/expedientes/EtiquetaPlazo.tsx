import { getFormatter, getTranslations } from "next-intl/server";
import { diasHasta, estadoPlazo, type Fecha } from "@/lib/plazos";

const COLORES = {
  vencido: "text-peligro",
  porVencer: "text-alerta",
  aTiempo: "text-tenue",
} as const;

/** Fecha de vencimiento con su estado (vencido, por vencer, a tiempo). */
export async function EtiquetaPlazo({ vencimiento, hoy }: { vencimiento: Fecha; hoy: Fecha }) {
  const t = await getTranslations("plazos");
  const formato = await getFormatter();
  const estado = estadoPlazo(vencimiento, hoy);
  const dias = diasHasta(vencimiento, hoy);
  const fecha = formato.dateTime(new Date(`${vencimiento}T12:00:00Z`), {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  return (
    <span className={`${COLORES[estado]} tabular-nums`}>
      {t(estado, { fecha, dias: Math.abs(dias) })}
    </span>
  );
}

export function formatoFecha(f: Fecha) {
  return new Date(`${f}T12:00:00Z`);
}
