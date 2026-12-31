import type { Metadata } from "next";
import Link from "next/link";
import type { DateTimeFormatOptions } from "next-intl";
import { getFormatter, getTranslations } from "next-intl/server";
import { claseBotonPrimario, claseBotonSecundario } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { Vacio } from "@/components/ui/Vacio";
import {
  diasCuadricula,
  fechaLocal,
  horaLocal,
  inicioMes,
  inicioSemana,
  sumarMeses,
} from "@/features/agenda/fechas";
import { obtenerInhabiles } from "@/features/agenda/inhabiles";
import { requerirModulo } from "@/features/cuentas/contexto";
import { metadatosDeModulo } from "@/features/modulos/PaginaModulo";
import { feriadosCostaRica, hoyCostaRica, sumarDias, type Fecha } from "@/lib/plazos";

export const generateMetadata: () => Promise<Metadata> = metadatosDeModulo("agenda");

type Vista = "mes" | "semana" | "lista";

interface Evento {
  id: string;
  titulo: string;
  tipo: "audiencia" | "vencimiento" | "cita" | "firma" | "otro";
  inicio: string;
  todo_el_dia: boolean;
  lugar: string | null;
  expediente_id: string | null;
}

const COLOR_TIPO: Record<Evento["tipo"], string> = {
  audiencia: "border-acento",
  vencimiento: "border-peligro",
  cita: "border-exito",
  firma: "border-alerta",
  otro: "border-sepia",
};

export default async function PaginaAgenda({
  searchParams,
}: {
  searchParams: Promise<{ vista?: string; fecha?: string }>;
}) {
  const sp = await searchParams;
  const vista: Vista = sp.vista === "semana" || sp.vista === "lista" ? sp.vista : "mes";
  const hoy = hoyCostaRica();
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(sp.fecha ?? "") ? (sp.fecha as Fecha) : hoy;
  const t = await getTranslations("agenda");
  const tModulo = await getTranslations("modulos.agenda");
  const tFeriados = await getTranslations("plazos.feriados");
  const formato = await getFormatter();
  const { supabase, despachoId } = await requerirModulo("agenda");

  const dias =
    vista === "mes"
      ? diasCuadricula(fecha)
      : vista === "semana"
        ? Array.from({ length: 7 }, (_, i) => sumarDias(inicioSemana(fecha), i))
        : Array.from({ length: 60 }, (_, i) => sumarDias(fecha, i));
  const desde = dias[0]!;
  const hasta = dias[dias.length - 1]!;

  const [{ data }, extras] = await Promise.all([
    supabase
      .from("eventos")
      .select("id, titulo, tipo, inicio, todo_el_dia, lugar, expediente_id")
      .eq("despacho_id", despachoId)
      .gte("inicio", `${desde}T06:00:00Z`)
      .lt("inicio", `${sumarDias(hasta, 1)}T06:00:00Z`)
      .order("inicio")
      .returns<Evento[]>(),
    obtenerInhabiles(supabase, despachoId),
  ]);
  const porDia = new Map<Fecha, Evento[]>();
  for (const e of data ?? []) {
    const f = fechaLocal(e.inicio);
    porDia.set(f, [...(porDia.get(f) ?? []), e]);
  }
  const feriados = new Map(
    [...new Set([desde.slice(0, 4), hasta.slice(0, 4)])].flatMap((a) =>
      feriadosCostaRica(Number(a)).map((f) => [f.fecha, tFeriados(f.nombre)] as const),
    ),
  );

  const anterior =
    vista === "mes" ? sumarMeses(fecha, -1) : sumarDias(fecha, vista === "semana" ? -7 : -60);
  const siguiente =
    vista === "mes" ? sumarMeses(fecha, 1) : sumarDias(fecha, vista === "semana" ? 7 : 60);
  const fechaLarga = (f: Fecha, opciones: DateTimeFormatOptions) =>
    formato.dateTime(new Date(`${f}T12:00:00Z`), { ...opciones, timeZone: "UTC" });
  const tituloPeriodo =
    vista === "mes"
      ? fechaLarga(inicioMes(fecha), { month: "long", year: "numeric" })
      : `${fechaLarga(desde, { day: "numeric", month: "short" })} – ${fechaLarga(hasta, { day: "numeric", month: "short", year: "numeric" })}`;

  const ChipEvento = ({ e }: { e: Evento }) => (
    <Link
      href={`/agenda/${e.id}`}
      className={`block truncate border-l-2 pl-1.5 text-xs hover:underline ${COLOR_TIPO[e.tipo]}`}
      title={e.titulo}
    >
      {e.todo_el_dia ? null : <span className="mr-1 tabular-nums">{horaLocal(e.inicio)}</span>}
      {e.titulo}
    </Link>
  );

  return (
    <div className="max-w-6xl">
      <EncabezadoPagina
        titulo={tModulo("titulo")}
        descripcion={tModulo("descripcion")}
        acciones={
          <>
            <Link href="/agenda/calculadora" className={claseBotonSecundario}>
              {t("calculadora")}
            </Link>
            <Link href={`/agenda/nuevo?fecha=${fecha}`} className={claseBotonPrimario}>
              {t("nuevoEvento")}
            </Link>
          </>
        }
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Link
            href={`/agenda?vista=${vista}&fecha=${anterior}`}
            className={claseBotonSecundario}
            aria-label={t("anterior")}
          >
            {t("anteriorCorto")}
          </Link>
          <Link href={`/agenda?vista=${vista}&fecha=${hoy}`} className={claseBotonSecundario}>
            {t("hoy")}
          </Link>
          <Link
            href={`/agenda?vista=${vista}&fecha=${siguiente}`}
            className={claseBotonSecundario}
            aria-label={t("siguiente")}
          >
            {t("siguienteCorto")}
          </Link>
          <h2 className="ml-3 font-serif text-2xl font-medium first-letter:uppercase">
            {tituloPeriodo}
          </h2>
        </div>
        <nav aria-label={t("vistas")}>
          <ul className="flex gap-4">
            {(["mes", "semana", "lista"] as const).map((v) => (
              <li key={v}>
                <Link
                  href={`/agenda?vista=${v}&fecha=${fecha}`}
                  aria-current={vista === v ? "page" : undefined}
                  className={
                    vista === v
                      ? "text-acento font-semibold underline underline-offset-4"
                      : "hover:underline"
                  }
                >
                  {t(`vista.${v}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {vista === "mes" ? (
        <div className="mt-6 overflow-x-auto">
          <table className="border-regla w-full min-w-[42rem] table-fixed border-collapse">
            <caption className="sr-only">{tituloPeriodo}</caption>
            <thead>
              <tr>
                {dias.slice(0, 7).map((d) => (
                  <th
                    key={d}
                    scope="col"
                    className="text-sepia pb-2 text-left text-sm font-semibold"
                  >
                    {fechaLarga(d, { weekday: "short" })}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 6 }, (_, semana) => (
                <tr key={semana}>
                  {dias.slice(semana * 7, semana * 7 + 7).map((d) => {
                    const fueraDeMes = d.slice(0, 7) !== fecha.slice(0, 7);
                    const feriado = feriados.get(d);
                    const inhabil = extras.has(d);
                    return (
                      <td
                        key={d}
                        className={`border-regla h-28 border p-1.5 align-top ${fueraDeMes ? "bg-lomo/40 text-sepia" : ""}`}
                      >
                        <div className="flex items-baseline justify-between gap-1">
                          <span
                            className={`text-sm tabular-nums ${d === hoy ? "bg-acento text-papel rounded-control px-1.5 font-semibold" : ""}`}
                          >
                            {Number(d.slice(8))}
                          </span>
                          {feriado || inhabil ? (
                            <span
                              className="text-alerta truncate text-[0.7rem]"
                              title={feriado ?? t("inhabil")}
                            >
                              {feriado ?? t("inhabil")}
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-1 space-y-0.5">
                          {(porDia.get(d) ?? []).slice(0, 3).map((e) => (
                            <ChipEvento key={e.id} e={e} />
                          ))}
                          {(porDia.get(d)?.length ?? 0) > 3 ? (
                            <Link
                              href={`/agenda?vista=lista&fecha=${d}`}
                              className="text-sepia text-xs hover:underline"
                            >
                              {t("masEventos", { total: (porDia.get(d)?.length ?? 0) - 3 })}
                            </Link>
                          ) : null}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ol className="mt-6">
          {dias
            .filter((d) => vista === "semana" || porDia.has(d))
            .map((d) => (
              <li
                key={d}
                className="border-regla grid gap-4 border-t py-4 sm:grid-cols-[11rem_1fr]"
              >
                <p
                  className={`tabular-nums ${d === hoy ? "text-acento font-semibold" : "text-sepia"}`}
                >
                  <span className="first-letter:uppercase">
                    {fechaLarga(d, { weekday: "long", day: "numeric", month: "short" })}
                  </span>
                  {feriados.get(d) ? (
                    <span className="text-alerta block text-sm">{feriados.get(d)}</span>
                  ) : null}
                </p>
                <ul className="space-y-2">
                  {(porDia.get(d) ?? []).map((e) => (
                    <li key={e.id} className={`border-l-2 pl-3 ${COLOR_TIPO[e.tipo]}`}>
                      <Link href={`/agenda/${e.id}`} className="font-semibold hover:underline">
                        {e.titulo}
                      </Link>
                      <p className="text-sepia text-sm">
                        {t(`tipos.${e.tipo}`)}
                        <span className="ml-3 tabular-nums">
                          {e.todo_el_dia ? t("todoElDia") : horaLocal(e.inicio)}
                        </span>
                        {e.lugar ? <span className="ml-3">{e.lugar}</span> : null}
                      </p>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
        </ol>
      )}
      {vista === "lista" && porDia.size === 0 ? <Vacio texto={t("sinEventos")} /> : null}
    </div>
  );
}
