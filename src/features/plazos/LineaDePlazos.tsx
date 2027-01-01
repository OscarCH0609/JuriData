import { GavelIcon, SignatureIcon, WarningIcon } from "@phosphor-icons/react/dist/ssr";
import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";

export type Area = "laboral" | "contencioso" | "amparo" | "notarial";

export type PlazoEnLinea = {
  id: string;
  /** Nombre del cliente o de la institución. */
  titular: string;
  /** Qué hay que hacer. */
  actuacion: string;
  area: Area;
  /** Posición (desde 0) en `dias` del primer y del último día hábil. */
  inicio: number;
  fin: number;
  /** Solo en audiencias y firmas: se dibujan como un punto, no como barra. */
  hora?: string;
};

type Props = {
  /** Días hábiles visibles, ya calculados y formateados. */
  dias: string[];
  /** Posición de hoy en `dias`. */
  hoy: number;
  plazos: PlazoEnLinea[];
};

/**
 * Línea de plazos: cada barra va desde el primer día hábil del plazo hasta su
 * vencimiento. Solo dibuja; el cálculo de días hábiles ocurre fuera.
 * En pantallas angostas se convierte en una lista con las fechas escritas.
 */
export function LineaDePlazos({ dias, hoy, plazos }: Props) {
  const t = useTranslations("plazos");
  const cuadricula = {
    "--columnas": `12rem repeat(${dias.length}, minmax(0, 1fr))`,
  } as CSSProperties;

  return (
    <div
      style={cuadricula}
      className="rounded-tarjeta ring-regla overflow-hidden text-sm ring-1 ring-inset"
    >
      <div
        aria-hidden
        className="border-regla bg-fondo/60 text-tenue hidden items-center border-b py-2 font-medium lg:grid lg:grid-cols-(--columnas)"
      >
        <span className="pl-4">{t("encabezado")}</span>
        {dias.map((dia, i) => (
          <span key={dia} className="text-center">
            {i === hoy ? (
              <span className="bg-acento text-superficie rounded-full px-2.5 py-1 font-semibold whitespace-nowrap">
                <span className="hidden xl:inline">{t("hoy")} </span>
                {dia}
              </span>
            ) : (
              dia
            )}
          </span>
        ))}
      </div>

      <div className="relative">
        <ul>
          {plazos.map((plazo) => {
            const vencido = plazo.fin < hoy;
            const color = `var(--color-${vencido ? "peligro" : plazo.area})`;
            const fecha = plazo.hora
              ? t("cita", { dia: dias[plazo.fin]!, hora: plazo.hora })
              : t("rango", { inicio: dias[plazo.inicio]!, fin: dias[plazo.fin]! });

            return (
              <li
                key={plazo.id}
                style={{ "--c": color } as CSSProperties}
                className="border-regla flex flex-col items-start gap-2 px-4 py-3 not-first:border-t lg:grid lg:min-h-12 lg:grid-cols-(--columnas) lg:items-center lg:gap-0 lg:p-0"
              >
                <div className="flex w-full flex-wrap justify-between gap-x-3 lg:block lg:pl-4">
                  <span className="font-medium">{plazo.titular}</span>
                  <span className="text-tenue lg:sr-only">
                    {vencido && <span className="text-peligro font-medium">{t("vencido")} </span>}
                    {fecha}
                  </span>
                </div>
                {plazo.hora ? (
                  <Cita plazo={plazo} totalDias={dias.length} />
                ) : (
                  <Barra plazo={plazo} vencido={vencido} llena={vencido || plazo.fin === hoy} />
                )}
              </li>
            );
          })}
        </ul>
        <span
          aria-hidden
          className="bg-acento/45 pointer-events-none absolute inset-y-0 hidden w-px lg:block"
          style={{ left: `calc(12rem + (100% - 12rem) * ${(hoy + 0.5) / dias.length})` }}
        />
      </div>
    </div>
  );
}

function Barra({
  plazo,
  vencido,
  llena,
}: {
  plazo: PlazoEnLinea;
  vencido: boolean;
  llena: boolean;
}) {
  return (
    <span
      style={{ gridColumn: `${plazo.inicio + 2} / ${plazo.fin + 3}` }}
      className={`rounded-control z-10 flex min-h-7 max-w-full items-center gap-1.5 px-2.5 py-1 font-medium lg:mx-1 ${
        llena
          ? "text-superficie bg-(--c) shadow-sm"
          : "bg-[color-mix(in_srgb,var(--c)_9%,white)] text-(--c) ring-1 ring-[color-mix(in_srgb,var(--c)_24%,white)] ring-inset"
      }`}
    >
      {vencido && <WarningIcon size={15} aria-hidden className="shrink-0" />}
      <span className="lg:truncate">{plazo.actuacion}</span>
    </span>
  );
}

function Cita({ plazo, totalDias }: { plazo: PlazoEnLinea; totalDias: number }) {
  const Icono = plazo.area === "notarial" ? SignatureIcon : GavelIcon;
  // En la mitad derecha el texto va antes del punto, para que no se corte.
  const alReves = plazo.fin >= totalDias / 2 + 1;
  const columna = alReves
    ? `${Math.max(2, plazo.fin)} / ${plazo.fin + 3}`
    : `${plazo.fin + 2} / ${Math.min(totalDias + 2, plazo.fin + 5)}`;
  // Centra el punto (1.625rem) en su día: la cita ocupa 3 columnas.
  const margen = "calc(100% / 6 - 0.8125rem)";

  return (
    <span
      style={
        {
          gridColumn: columna,
          "--margen": margen,
        } as CSSProperties
      }
      className={`z-10 flex items-center gap-2 font-medium text-(--c) ${
        alReves ? "lg:mr-(--margen) lg:flex-row-reverse" : "lg:ml-(--margen)"
      }`}
    >
      <span className="text-superficie grid size-6.5 shrink-0 place-items-center rounded-full bg-(--c) shadow-sm">
        <Icono size={15} aria-hidden />
      </span>
      <span className="lg:truncate">
        <span aria-hidden className="tabular-nums">
          {plazo.hora}{" "}
        </span>
        {plazo.actuacion}
      </span>
    </span>
  );
}
