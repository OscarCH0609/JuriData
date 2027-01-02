"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useActionState } from "react";
import { Campo } from "@/components/ui/Campo";
import { claseBotonPrimario, claseControl } from "@/components/ui/clases";
import { Formulario } from "@/components/ui/Formulario";
import { Mensaje } from "@/components/ui/Mensaje";
import { calcularTarifas, type ResultadoCalculo } from "./acciones";

export function CalculadoraTarifas({
  tablas,
}: {
  tablas: { id: string; nombre: string; tipo: string }[];
}) {
  const t = useTranslations("cobros.calculadoraPagina");
  const formato = useFormatter();
  const [estado, accion, pendiente] = useActionState<ResultadoCalculo, FormData>(
    calcularTarifas,
    {},
  );
  const dinero = (n: number) =>
    formato.number(n, { style: "currency", currency: "CRC", currencyDisplay: "narrowSymbol" });
  const sumaTotal =
    (estado.resultados ?? []).reduce((a, r) => a + Math.round(r.total * 100), 0) / 100;

  return (
    <Formulario accion={accion} className="space-y-6">
      <Campo requerido id="monto" etiqueta={t("monto")} ayuda={t("montoAyuda")}>
        <input
          id="monto"
          name="monto"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          required
          className={`${claseControl} max-w-xs tabular-nums`}
        />
      </Campo>
      <fieldset>
        <legend className="text-sm font-semibold">{t("tablas")}</legend>
        <ul className="mt-2 space-y-1">
          {tablas.map((tabla) => (
            <li key={tabla.id}>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="tablas"
                  value={tabla.id}
                  defaultChecked
                  className="size-4"
                />
                {tabla.nombre}
                <span className="text-tenue text-sm">{t(`tipos.${tabla.tipo}`)}</span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      <button type="submit" disabled={pendiente} className={claseBotonPrimario}>
        {t("calcular")}
      </button>
      {estado.error ? <Mensaje tipo="error" texto={t("error")} /> : null}

      {estado.resultados ? (
        <div role="status" className="space-y-8">
          {estado.resultados.map((r) => (
            <section key={r.nombre} className="tarjeta">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <h2 className="text-base font-semibold">{r.nombre}</h2>
                <p className="text-2xl font-semibold tabular-nums">{dinero(r.total)}</p>
              </div>
              <table className="mt-3 w-full text-sm">
                <caption className="sr-only">{t("detalle")}</caption>
                <thead className="text-tenue">
                  <tr>
                    <th scope="col" className="py-1 text-left font-semibold">
                      {t("tramo")}
                    </th>
                    <th scope="col" className="py-1 text-right font-semibold">
                      {t("base")}
                    </th>
                    <th scope="col" className="py-1 text-right font-semibold">
                      {t("porcentaje")}
                    </th>
                    <th scope="col" className="py-1 text-right font-semibold">
                      {t("resultado")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-regla divide-y tabular-nums">
                  {r.detalle.map((d) => (
                    <tr key={d.desde}>
                      <td className="py-1">
                        {d.hasta === null
                          ? t("desdeSinTope", { desde: dinero(d.desde) })
                          : t("rango", { desde: dinero(d.desde), hasta: dinero(d.hasta) })}
                      </td>
                      <td className="py-1 text-right">{dinero(d.base)}</td>
                      <td className="py-1 text-right">
                        {formato.number(d.porcentaje / 100, {
                          style: "percent",
                          maximumFractionDigits: 3,
                        })}
                      </td>
                      <td className="py-1 text-right">{dinero(d.monto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {r.seAplicoMinimo ? (
                <p className="text-tenue mt-2 text-sm">{t("minimoAplicado")}</p>
              ) : null}
            </section>
          ))}
          {estado.resultados.length > 1 ? (
            <p className="border-tinta flex justify-between border-t-2 pt-3">
              <span className="font-semibold">{t("total")}</span>
              <span className="text-2xl font-semibold tabular-nums">{dinero(sumaTotal)}</span>
            </p>
          ) : null}
          <p className="text-tenue text-sm">{t("advertencia")}</p>
        </div>
      ) : null}
    </Formulario>
  );
}
