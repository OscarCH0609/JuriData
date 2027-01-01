import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { claseBotonSecundario } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { requerirModulo } from "@/features/cuentas/contexto";
import { metadatosDeModulo } from "@/features/modulos/PaginaModulo";
import { resumenMensual, totalAnual, type FilaMensual } from "@/features/reportes/calculos";
import { anioValido, datosDelAnio } from "@/features/reportes/datos";
import { hoyCostaRica } from "@/lib/plazos";

export const generateMetadata: () => Promise<Metadata> = metadatosDeModulo("reportes");

const COLUMNAS = [
  "honorarios",
  "ivaCobrado",
  "reembolsables",
  "cobrado",
  "gastos",
  "ivaSoportado",
  "ivaNeto",
] as const;

export default async function PaginaReportes({
  searchParams,
}: {
  searchParams: Promise<{ anio?: string }>;
}) {
  const sp = await searchParams;
  const actual = Number(hoyCostaRica().slice(0, 4));
  const anio = anioValido(sp.anio, actual);
  const { supabase, despachoId } = await requerirModulo("reportes");
  const t = await getTranslations("reportes");
  const tModulo = await getTranslations("modulos.reportes");
  const formato = await getFormatter();
  const datos = await datosDelAnio(supabase, despachoId, anio);
  const monedas = (["CRC", "USD"] as const).filter(
    (m) =>
      m === "CRC" || [...datos.cargos, ...datos.pagos, ...datos.gastos].some((x) => x.moneda === m),
  );
  const mes = (n: number) =>
    formato.dateTime(new Date(Date.UTC(anio, n - 1, 15)), { month: "long", timeZone: "UTC" });

  return (
    <div className="max-w-6xl">
      <EncabezadoPagina
        titulo={tModulo("titulo")}
        descripcion={tModulo("descripcion")}
        acciones={
          <Link href="/reportes/gastos" className={claseBotonSecundario}>
            {t("gastosDelDespacho")}
          </Link>
        }
      />

      <p role="note" className="border-alerta text-tinta mt-6 border-l-4 py-1 pl-4">
        {t("advertencia")}
      </p>

      <nav aria-label={t("anio")} className="mt-6 flex items-center gap-4">
        <Link href={`/reportes?anio=${anio - 1}`} className="text-acento hover:underline">
          {String(anio - 1)}
        </Link>
        <span className="text-xl font-semibold tabular-nums">{String(anio)}</span>
        {anio < actual ? (
          <Link href={`/reportes?anio=${anio + 1}`} className="text-acento hover:underline">
            {String(anio + 1)}
          </Link>
        ) : null}
      </nav>

      {monedas.map((moneda) => {
        const filas = resumenMensual(anio, moneda, datos.cargos, datos.pagos, datos.gastos);
        const total = totalAnual(filas);
        const dinero = (n: number) =>
          formato.number(n, {
            style: "currency",
            currency: moneda,
            currencyDisplay: "narrowSymbol",
          });
        const celda = (f: Omit<FilaMensual, "mes">, k: (typeof COLUMNAS)[number]) => (
          <td
            key={k}
            className={`px-2 py-2 text-right tabular-nums ${f[k] === 0 ? "text-tenue" : ""}`}
          >
            {dinero(f[k])}
          </td>
        );
        return (
          <section key={moneda} className="mt-10">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 className="text-lg font-semibold">{t("ivaMensual", { moneda })}</h2>
              <a
                href={`/api/reportes/iva-mensual?anio=${anio}&moneda=${moneda}`}
                className="text-acento text-sm hover:underline"
              >
                {t("exportarCsv")}
              </a>
            </div>
            {moneda === "USD" ? (
              <p className="text-tenue mt-1 text-sm">{t("dolaresAyuda")}</p>
            ) : null}
            <div className="relative mt-4 overflow-x-auto">
              <table className="w-full min-w-[56rem] text-sm">
                <thead className="text-tenue border-regla border-b">
                  <tr>
                    <th scope="col" className="py-2 pr-2 text-left font-semibold">
                      {t("mes")}
                    </th>
                    {COLUMNAS.map((k) => (
                      <th key={k} scope="col" className="px-2 py-2 text-right font-semibold">
                        {t(`columnas.${k}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-regla divide-y">
                  {filas.map((f) => (
                    <tr key={f.mes}>
                      <th
                        scope="row"
                        className="py-2 pr-2 text-left font-normal first-letter:uppercase"
                      >
                        {mes(f.mes)}
                      </th>
                      {COLUMNAS.map((k) => celda(f, k))}
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-tinta border-t-2 font-semibold">
                  <tr>
                    <th scope="row" className="py-2 pr-2 text-left">
                      {t("total")}
                    </th>
                    {COLUMNAS.map((k) => celda(total, k))}
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        );
      })}

      <section className="tarjeta mt-5">
        <h2 className="text-lg font-semibold">{t("renta")}</h2>
        <p className="text-tenue mt-1 max-w-prose">{t("rentaAyuda")}</p>
        <a
          href={`/api/reportes/anual?anio=${anio}`}
          className="text-acento mt-3 inline-block hover:underline"
        >
          {t("exportarAnual")}
        </a>
      </section>

      <section className="tarjeta mt-5">
        <h2 className="text-lg font-semibold">{t("columnasExplicadas")}</h2>
        <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[12rem_1fr]">
          {COLUMNAS.map((k) => (
            <div key={k} className="contents">
              <dt className="font-semibold">{t(`columnas.${k}`)}</dt>
              <dd className="text-tenue">{t(`explicacion.${k}`)}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
