import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { estadoPlazo, type Fecha } from "@/lib/plazos";
import type { Quincena } from "@/lib/protocolo";

/** Lista de índices quincenales pendientes con su vencimiento. */
export async function AvisoIndices({
  pendientes,
  hoy,
}: {
  pendientes: (Quincena & { vence: Fecha })[];
  hoy: Fecha;
}) {
  const t = await getTranslations("protocolo.indice");
  const formato = await getFormatter();
  if (pendientes.length === 0) return <p className="text-exito text-sm">{t("alDia")}</p>;
  const color = {
    vencido: "text-peligro",
    porVencer: "text-alerta",
    aTiempo: "text-sepia",
  } as const;

  return (
    <ul className="divide-regla divide-y">
      {pendientes.map((q) => {
        const estado = estadoPlazo(q.vence, hoy);
        const mes = formato.dateTime(new Date(Date.UTC(q.anio, q.mes - 1, 15)), {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        });
        return (
          <li
            key={`${q.anio}-${q.mes}-${q.quincena}`}
            className="flex flex-wrap items-baseline justify-between gap-x-4 py-2"
          >
            <Link
              href={`/protocolo/indice?anio=${q.anio}&mes=${q.mes}&q=${q.quincena}`}
              className="text-acento hover:underline"
            >
              {t(q.quincena === 1 ? "primeraDe" : "segundaDe", { mes })}
            </Link>
            <span className={`text-sm tabular-nums ${color[estado]}`}>
              {t(estado === "vencido" ? "vencioEl" : "venceEl", {
                fecha: formato.dateTime(new Date(`${q.vence}T12:00:00Z`), {
                  dateStyle: "medium",
                  timeZone: "UTC",
                }),
              })}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
