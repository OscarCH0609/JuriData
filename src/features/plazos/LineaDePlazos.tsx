import { GavelIcon, SignatureIcon, UsersIcon, WarningIcon } from "@phosphor-icons/react/dist/ssr";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { ColorArea } from "./colores";

export type FilaDePlazo = {
  id: string;
  /** Cliente, expediente o institución. */
  titular: string;
  /** Qué hay que hacer. */
  actuacion: string;
  /** Fecha o rango reales, ya formateados. */
  fecha: string;
  color: ColorArea;
  /** Posición (desde 0) en `dias` del primer y del último día de la barra. */
  inicio: number;
  fin: number;
  estado: "vencido" | "hoy" | "pendiente";
  /** El plazo empezó antes del primer día visible. */
  empiezaAntes?: boolean;
  /** Solo en audiencias, citas y firmas: se dibujan como un punto, no como barra. */
  cita?: { momento: string; tipo: "audiencia" | "firma" | "reunion" };
  href?: string;
};

type Props = {
  /** Días hábiles visibles, ya calculados y formateados. */
  dias: string[];
  /** Posición de hoy en `dias`, o null si hoy no es hábil. */
  hoy: number | null;
  filas: FilaDePlazo[];
};

const ICONOS = { audiencia: GavelIcon, firma: SignatureIcon, reunion: UsersIcon };

/**
 * Línea de plazos: cada barra va desde el primer día hábil del plazo hasta su
 * vencimiento. Solo dibuja; `construir.ts` calcula las posiciones.
 * En pantallas angostas se convierte en una lista con las fechas escritas.
 */
export function LineaDePlazos({ dias, hoy, filas }: Props) {
  const t = useTranslations("lineaPlazos");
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
          <span key={dia} className="text-center whitespace-nowrap">
            {i === hoy ? (
              <span className="bg-acento text-superficie rounded-full px-2 py-1 font-semibold">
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
          {filas.map((fila) => (
            <li
              key={fila.id}
              style={
                {
                  "--c": `var(--color-${fila.estado === "vencido" ? "peligro" : fila.color})`,
                } as CSSProperties
              }
              className="border-regla hover:bg-fondo/60 relative flex flex-col items-start gap-2 px-4 py-3 not-first:border-t lg:grid lg:min-h-12 lg:grid-cols-(--columnas) lg:items-center lg:gap-0 lg:p-0"
            >
              <div className="flex w-full min-w-0 flex-wrap justify-between gap-x-3 lg:block lg:px-4">
                <span className="block font-medium lg:truncate" title={fila.titular}>
                  {fila.titular}
                </span>
                <span className="text-tenue lg:sr-only">
                  {fila.estado === "vencido" ? (
                    <span className="text-peligro font-medium">{t("vencido")} </span>
                  ) : null}
                  {fila.fecha}
                </span>
              </div>
              {fila.cita ? (
                <Cita fila={fila} cita={fila.cita} totalDias={dias.length} />
              ) : (
                <Barra fila={fila} />
              )}
            </li>
          ))}
        </ul>
        {hoy !== null ? (
          <span
            aria-hidden
            className="bg-acento/45 pointer-events-none absolute inset-y-0 hidden w-px lg:block"
            style={{ left: `calc(12rem + (100% - 12rem) * ${(hoy + 0.5) / dias.length})` }}
          />
        ) : null}
      </div>
    </div>
  );
}

/** El enlace cubre toda la fila, para que el objetivo táctil sea amplio. */
function Texto({ fila, className }: { fila: FilaDePlazo; className?: string }) {
  return fila.href ? (
    <Link
      href={fila.href}
      title={`${fila.actuacion} · ${fila.fecha}`}
      className={`after:absolute after:inset-0 ${className}`}
    >
      {fila.actuacion}
    </Link>
  ) : (
    <span className={className}>{fila.actuacion}</span>
  );
}

function Barra({ fila }: { fila: FilaDePlazo }) {
  const llena = fila.estado !== "pendiente";
  // Una barra de uno o dos días no alcanza para su texto: se escribe al lado.
  const corta = fila.fin - fila.inicio < 2;
  const fondo = llena
    ? "bg-(--c) shadow-sm"
    : "bg-[color-mix(in_srgb,var(--c)_9%,white)] ring-1 ring-[color-mix(in_srgb,var(--c)_24%,white)] ring-inset";
  const icono =
    fila.estado === "vencido" ? <WarningIcon size={15} aria-hidden className="shrink-0" /> : null;
  const forma = `rounded-control flex min-h-7 items-center gap-1.5 px-2.5 py-1 font-medium ${
    fila.empiezaAntes ? "lg:rounded-l-none lg:ml-0 lg:mr-1" : "lg:mx-1"
  }`;

  if (corta) {
    const alReves = fila.inicio > 4;
    return (
      <>
        <span
          aria-hidden
          style={{ gridColumn: `${fila.inicio + 2} / ${fila.fin + 3}`, gridRow: 1 }}
          className={`${forma} ${fondo} hidden justify-center lg:flex ${llena ? "text-superficie" : "text-(--c)"}`}
        >
          {icono}
        </span>
        <span
          style={{
            gridColumn: alReves ? `2 / ${fila.inicio + 2}` : `${fila.fin + 3} / -1`,
            gridRow: 1,
          }}
          className={`z-10 max-w-full font-medium text-(--c) lg:min-w-0 lg:px-1.5 ${alReves ? "lg:justify-self-end" : ""}`}
        >
          <Texto fila={fila} className="lg:bg-superficie block lg:truncate lg:rounded-sm lg:px-1" />
        </span>
      </>
    );
  }
  return (
    <span
      style={{ gridColumn: `${fila.inicio + 2} / ${fila.fin + 3}`, gridRow: 1 }}
      className={`${forma} ${fondo} z-10 max-w-full min-w-0 ${llena ? "text-superficie" : "text-(--c)"}`}
    >
      {icono}
      <Texto fila={fila} className="lg:truncate" />
    </span>
  );
}

function Cita({
  fila,
  cita,
  totalDias,
}: {
  fila: FilaDePlazo;
  cita: NonNullable<FilaDePlazo["cita"]>;
  totalDias: number;
}) {
  const Icono = ICONOS[cita.tipo];
  // En la mitad derecha el texto va antes del punto, para que no se corte.
  const alReves = fila.fin >= totalDias / 2;
  const columnas = alReves ? fila.fin + 1 : totalDias - fila.fin;
  // Centra el punto (1.625rem) en la columna de su día.
  const margen = `calc(100% / ${columnas * 2} - 0.8125rem)`;

  return (
    <span
      style={
        {
          gridColumn: alReves ? `2 / ${fila.fin + 3}` : `${fila.fin + 2} / -1`,
          gridRow: 1,
          "--margen": margen,
        } as CSSProperties
      }
      className={`z-10 flex min-w-0 items-center gap-2 font-medium text-(--c) ${
        alReves ? "lg:mr-(--margen) lg:flex-row-reverse" : "lg:ml-(--margen)"
      }`}
    >
      <span className="text-superficie grid size-6.5 shrink-0 place-items-center rounded-full bg-(--c) shadow-sm">
        <Icono size={15} aria-hidden />
      </span>
      <span className="lg:bg-superficie min-w-0 lg:truncate lg:rounded-sm lg:px-1">
        {cita.momento ? (
          <span aria-hidden className="hidden tabular-nums lg:inline">
            {cita.momento}{" "}
          </span>
        ) : null}
        <Texto fila={fila} />
      </span>
    </span>
  );
}
