import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Campo } from "@/components/ui/Campo";
import { claseControl, claseEnlace } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { Vacio } from "@/components/ui/Vacio";
import { eliminarGasto, registrarGasto } from "@/features/cobros/acciones";
import { FormularioAccion } from "@/features/configuracion/FormularioAccion";
import { requerirModulo } from "@/features/cuentas/contexto";
import { anioValido } from "@/features/reportes/datos";
import type { Moneda } from "@/lib/dinero";
import { hoyCostaRica } from "@/lib/plazos";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("reportes");
  return { title: t("gastosDelDespacho") };
}

interface Gasto {
  id: string;
  fecha: string;
  proveedor: string;
  descripcion: string | null;
  categoria: string;
  moneda: Moneda;
  monto: number;
  iva: number;
  numero_comprobante: string | null;
}

export default async function PaginaGastos({
  searchParams,
}: {
  searchParams: Promise<{ anio?: string }>;
}) {
  const sp = await searchParams;
  const hoy = hoyCostaRica();
  const anio = anioValido(sp.anio, Number(hoy.slice(0, 4)));
  const { supabase, despachoId } = await requerirModulo("reportes");
  const t = await getTranslations("reportes");
  const g = await getTranslations("reportes.gastos");
  const tf = await getTranslations("cobros.formulario");
  const formato = await getFormatter();
  const { data } = await supabase
    .from("gastos_despacho")
    .select("id, fecha, proveedor, descripcion, categoria, moneda, monto, iva, numero_comprobante")
    .eq("despacho_id", despachoId)
    .gte("fecha", `${anio}-01-01`)
    .lte("fecha", `${anio}-12-31`)
    .order("fecha", { ascending: false })
    .returns<Gasto[]>();

  return (
    <div className="max-w-5xl">
      <EncabezadoPagina titulo={t("gastosDelDespacho")} descripcion={g("descripcionPagina")} />
      <p className="mt-4">
        <a href={`/api/reportes/gastos?anio=${anio}`} className={claseEnlace}>
          {t("exportarCsv")}
        </a>
      </p>

      <section className="tarjeta mt-5">
        <h2 className="text-lg font-semibold">{g("nuevo")}</h2>
        <FormularioAccion
          limpiar
          accion={registrarGasto}
          textoBoton={g("guardar")}
          className="mt-4 space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <Campo requerido id="fecha" etiqueta={g("fecha")}>
              <input
                id="fecha"
                name="fecha"
                type="date"
                required
                defaultValue={hoy}
                className={`${claseControl} tabular-nums`}
              />
            </Campo>
            <Campo requerido id="proveedor" etiqueta={g("proveedor")}>
              <input
                id="proveedor"
                name="proveedor"
                required
                maxLength={200}
                className={claseControl}
              />
            </Campo>
            <Campo requerido id="categoria" etiqueta={g("categoria")}>
              <input
                id="categoria"
                name="categoria"
                required
                maxLength={60}
                list="categorias"
                defaultValue={g("categorias.general")}
                className={claseControl}
              />
              <datalist id="categorias">
                {(
                  [
                    "general",
                    "alquiler",
                    "servicios",
                    "papeleria",
                    "timbres",
                    "transporte",
                    "tecnologia",
                  ] as const
                ).map((c) => (
                  <option key={c} value={g(`categorias.${c}`)} />
                ))}
              </datalist>
            </Campo>
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <Campo requerido id="moneda" etiqueta={g("moneda")}>
              <select
                id="moneda"
                name="moneda"
                required
                defaultValue="CRC"
                className={claseControl}
              >
                <option value="CRC">{tf("monedas.CRC")}</option>
                <option value="USD">{tf("monedas.USD")}</option>
              </select>
            </Campo>
            <Campo requerido id="monto" etiqueta={g("monto")} ayuda={g("montoAyuda")}>
              <input
                id="monto"
                name="monto"
                type="number"
                min={0}
                step="0.01"
                required
                className={`${claseControl} tabular-nums`}
              />
            </Campo>
            <Campo requerido id="iva" etiqueta={g("iva")}>
              <input
                id="iva"
                name="iva"
                required
                type="number"
                min={0}
                step="0.01"
                defaultValue={0}
                className={`${claseControl} tabular-nums`}
              />
            </Campo>
            <Campo id="numero_comprobante" etiqueta={g("comprobante")}>
              <input
                id="numero_comprobante"
                name="numero_comprobante"
                maxLength={60}
                className={claseControl}
              />
            </Campo>
          </div>
          <Campo id="descripcion" etiqueta={g("descripcion")}>
            <input id="descripcion" name="descripcion" maxLength={300} className={claseControl} />
          </Campo>
        </FormularioAccion>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-semibold tabular-nums">{g("delAnio", { anio })}</h2>
        {(data ?? []).length === 0 ? (
          <Vacio texto={g("vacio")} />
        ) : (
          <div className="relative mt-4 overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead className="text-tenue border-regla border-b">
                <tr>
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    {g("fecha")}
                  </th>
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    {g("proveedor")}
                  </th>
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    {g("categoria")}
                  </th>
                  <th scope="col" className="py-2 pr-3 text-right font-semibold">
                    {g("monto")}
                  </th>
                  <th scope="col" className="py-2 pr-3 text-right font-semibold">
                    {g("iva")}
                  </th>
                  <th scope="col" className="sr-only">
                    {g("acciones")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-regla divide-y">
                {(data ?? []).map((x) => (
                  <tr key={x.id} className="align-top">
                    <td className="py-2 pr-3 whitespace-nowrap tabular-nums">
                      {formato.dateTime(new Date(`${x.fecha}T12:00:00Z`), {
                        dateStyle: "medium",
                        timeZone: "UTC",
                      })}
                    </td>
                    <td className="py-2 pr-3">
                      {x.proveedor}
                      {x.descripcion ? (
                        <span className="text-tenue block text-xs">{x.descripcion}</span>
                      ) : null}
                      {x.numero_comprobante ? (
                        <span className="text-tenue block text-xs tabular-nums">
                          {x.numero_comprobante}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-2 pr-3">{x.categoria}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {formato.number(Number(x.monto), {
                        style: "currency",
                        currency: x.moneda,
                        currencyDisplay: "narrowSymbol",
                      })}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {formato.number(Number(x.iva), {
                        style: "currency",
                        currency: x.moneda,
                        currencyDisplay: "narrowSymbol",
                      })}
                    </td>
                    <td className="py-2 text-right">
                      <form action={eliminarGasto}>
                        <input type="hidden" name="id" value={x.id} />
                        <button type="submit" className="text-peligro text-xs hover:underline">
                          {g("eliminar")}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
