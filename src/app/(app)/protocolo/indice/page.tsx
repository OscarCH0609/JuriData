import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import {
  claseBotonPrimario,
  claseBotonSecundario,
  claseControl,
  claseEnlace,
} from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { Vacio } from "@/components/ui/Vacio";
import { obtenerInhabiles } from "@/features/agenda/inhabiles";
import { requerirModulo } from "@/features/cuentas/contexto";
import { marcarIndice } from "@/features/protocolo/acciones";
import { escriturasDeQuincena, leerQuincena } from "@/features/protocolo/datosIndice";
import { hoyCostaRica } from "@/lib/plazos";
import { quincenaAnterior, quincenaDe, rangoQuincena, vencimientoIndice } from "@/lib/protocolo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("protocolo.indice");
  return { title: t("titulo") };
}

export default async function PaginaIndice({
  searchParams,
}: {
  searchParams: Promise<{ anio?: string; mes?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const { supabase, perfil, despachoId } = await requerirModulo("protocolo");
  if (!perfil.es_notario) notFound();
  const t = await getTranslations("protocolo.indice");
  const tp = await getTranslations("protocolo");
  const formato = await getFormatter();
  const hoy = hoyCostaRica();
  const q = leerQuincena(sp, quincenaAnterior(quincenaDe(hoy)));
  const { desde, hasta } = rangoQuincena(q);
  const [{ escrituras, presentado }, inhabiles] = await Promise.all([
    escriturasDeQuincena(q),
    obtenerInhabiles(supabase, despachoId),
  ]);
  const vence = vencimientoIndice(q, inhabiles);
  const fecha = (f: string) =>
    formato.dateTime(new Date(`${f}T12:00:00Z`), { dateStyle: "long", timeZone: "UTC" });
  const anterior = quincenaAnterior(q);
  const siguiente =
    q.quincena === 1
      ? { ...q, quincena: 2 }
      : q.mes === 12
        ? { anio: q.anio + 1, mes: 1, quincena: 1 }
        : { anio: q.anio, mes: q.mes + 1, quincena: 1 };
  const enlace = (x: { anio: number; mes: number; quincena: number }) =>
    `/protocolo/indice?anio=${x.anio}&mes=${x.mes}&q=${x.quincena}`;
  const consulta = `anio=${q.anio}&mes=${q.mes}&q=${q.quincena}`;

  return (
    <div className="max-w-5xl">
      <EncabezadoPagina
        titulo={t("titulo")}
        descripcion={t("periodo", { desde: fecha(desde), hasta: fecha(hasta) })}
      />
      <nav aria-label={t("navegar")} className="mt-4 flex flex-wrap gap-6">
        <Link href="/protocolo" className={claseEnlace}>
          {t("volver")}
        </Link>
        <Link href={enlace(anterior)} className={claseEnlace}>
          {t("anterior")}
        </Link>
        <Link href={enlace(siguiente)} className={claseEnlace}>
          {t("siguiente")}
        </Link>
      </nav>

      <div className="border-regla mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-b py-4">
        <p>
          {presentado ? (
            <span className="text-exito">
              {t("presentadoEl", {
                fecha: formato.dateTime(new Date(presentado.presentado_en), {
                  dateStyle: "medium",
                }),
              })}
            </span>
          ) : (
            <span className="tabular-nums">{t("venceEl", { fecha: fecha(vence) })}</span>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <a href={`/api/protocolo/indice?${consulta}`} className={claseBotonSecundario}>
            {t("exportar")}
          </a>
          <form action={marcarIndice} className="flex items-center gap-2">
            <input type="hidden" name="anio" value={q.anio} />
            <input type="hidden" name="mes" value={q.mes} />
            <input type="hidden" name="quincena" value={q.quincena} />
            <input type="hidden" name="presentado" value={presentado ? "no" : "si"} />
            {presentado ? null : (
              <>
                <label htmlFor="comprobante" className="sr-only">
                  {t("comprobante")}
                </label>
                <input
                  id="comprobante"
                  name="comprobante"
                  maxLength={100}
                  placeholder={t("comprobante")}
                  className={`${claseControl} w-44`}
                />
              </>
            )}
            <button
              type="submit"
              className={presentado ? claseBotonSecundario : claseBotonPrimario}
            >
              {presentado ? t("desmarcar") : t("marcarPresentado")}
            </button>
          </form>
        </div>
      </div>
      <p className="text-tenue mt-3 text-sm">{t("ayudaPresentacion")}</p>

      {escrituras.length === 0 ? (
        <Vacio texto={t("sinEscrituras")} />
      ) : (
        <div className="relative mt-6 overflow-x-auto">
          <table className="w-full min-w-[48rem] text-left text-sm">
            <thead className="text-tenue border-regla border-b">
              <tr>
                <th scope="col" className="py-2 pr-3 font-semibold">
                  {t("columnas.numero")}
                </th>
                <th scope="col" className="py-2 pr-3 font-semibold">
                  {t("columnas.fecha")}
                </th>
                <th scope="col" className="py-2 pr-3 font-semibold">
                  {t("columnas.tomoFolio")}
                </th>
                <th scope="col" className="py-2 pr-3 font-semibold">
                  {t("columnas.acto")}
                </th>
                <th scope="col" className="py-2 pr-3 font-semibold">
                  {t("columnas.otorgantes")}
                </th>
                <th scope="col" className="py-2 text-right font-semibold">
                  {t("columnas.cuantia")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-regla divide-y">
              {escrituras.map((e) => (
                <tr key={e.id} className="align-top">
                  <td className="py-2 pr-3 tabular-nums">{e.numero}</td>
                  <td className="py-2 pr-3 whitespace-nowrap tabular-nums">{fecha(e.fecha)}</td>
                  <td className="py-2 pr-3 tabular-nums">
                    {tp("tomoFolio", {
                      tomo: e.tomo?.numero ?? 0,
                      desde: e.folio_inicio,
                      hasta: e.folio_fin,
                    })}
                  </td>
                  <td className="py-2 pr-3">
                    {e.acto}
                    {e.estado === "no_paso" ? (
                      <span className="text-peligro block text-xs">{tp("noPaso")}</span>
                    ) : null}
                  </td>
                  <td className="py-2 pr-3">{e.otorgantes}</td>
                  <td className="py-2 text-right tabular-nums">
                    {e.cuantia !== null
                      ? formato.number(Number(e.cuantia), {
                          style: "currency",
                          currency: e.moneda,
                          currencyDisplay: "narrowSymbol",
                        })
                      : t("sinCuantia")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
