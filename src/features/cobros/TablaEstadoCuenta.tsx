import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import type { Movimiento } from "./consultas";

/**
 * Tabla de movimientos con saldo acumulado. Se usa en la app y en la versión
 * para imprimir; `locale` permite generarla en el idioma del cliente.
 */
export async function TablaEstadoCuenta({
  movimientos,
  moneda,
  locale,
  acciones,
}: {
  movimientos: (Movimiento & { tipo: string })[];
  moneda: "CRC" | "USD";
  locale?: string;
  acciones?: (m: Movimiento) => ReactNode;
}) {
  const t = await getTranslations({ locale: locale as string, namespace: "estadoCuenta" });
  const formato = await getFormatter({ locale: locale as string });
  const dinero = (n: number) =>
    formato.number(n, { style: "currency", currency: moneda, currencyDisplay: "narrowSymbol" });
  const filas = movimientos.filter((m) => m.moneda === moneda);

  return (
    <table className="w-full min-w-[36rem] text-left text-sm print:min-w-0">
      <thead className="text-tenue border-regla border-b">
        <tr>
          <th scope="col" className="py-2 pr-4 font-semibold">
            {t("fecha")}
          </th>
          <th scope="col" className="py-2 pr-4 font-semibold">
            {t("concepto")}
          </th>
          <th scope="col" className="py-2 pr-4 text-right font-semibold">
            {t("cargo")}
          </th>
          <th scope="col" className="py-2 pr-4 text-right font-semibold">
            {t("abono")}
          </th>
          <th scope="col" className="py-2 text-right font-semibold">
            {t("saldo")}
          </th>
          {acciones ? (
            <th scope="col" className="sr-only">
              {t("acciones")}
            </th>
          ) : null}
        </tr>
      </thead>
      <tbody className="divide-regla divide-y">
        {filas.map((m) => (
          <tr key={m.id} className="align-top">
            <td className="py-2 pr-4 whitespace-nowrap tabular-nums">
              {formato.dateTime(new Date(`${m.fecha}T12:00:00Z`), {
                dateStyle: "medium",
                timeZone: "UTC",
              })}
            </td>
            <td className="py-2 pr-4">
              {m.tabla === "pagos" ? t(`pago.${m.tipo}`) : m.descripcion}
              {m.tabla === "pagos" && m.descripcion ? (
                <span className="text-tenue ml-2">{m.descripcion}</span>
              ) : null}
              {m.tabla === "cargos" && m.iva > 0 ? (
                <span className="text-tenue block text-xs">
                  {t("incluyeIva", { iva: dinero(m.iva) })}
                </span>
              ) : null}
              {m.tabla === "cargos" && m.tipo === "gasto" ? (
                <span className="text-tenue block text-xs">{t("gastoReembolsable")}</span>
              ) : null}
              {m.expediente ? (
                <span className="text-tenue block text-xs">{m.expediente}</span>
              ) : null}
            </td>
            <td className="py-2 pr-4 text-right tabular-nums">
              {m.cargo ? dinero(m.cargo) : null}
            </td>
            <td className="py-2 pr-4 text-right tabular-nums">
              {m.abono ? dinero(m.abono) : null}
            </td>
            <td className="py-2 text-right font-semibold tabular-nums">{dinero(m.saldo)}</td>
            {acciones ? <td className="py-2 pl-3 text-right">{acciones(m)}</td> : null}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
