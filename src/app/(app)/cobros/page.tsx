import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { claseBotonPrimario, claseBotonSecundario } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { Vacio } from "@/components/ui/Vacio";
import { requerirModulo } from "@/features/cuentas/contexto";
import { metadatosDeModulo } from "@/features/modulos/PaginaModulo";
import type { Moneda } from "@/lib/dinero";

export const generateMetadata: () => Promise<Metadata> = metadatosDeModulo("cobros");

interface Saldo {
  cliente_id: string;
  moneda: Moneda;
  cargado: number;
  pagado: number;
  saldo: number;
}

export default async function PaginaCobros({
  searchParams,
}: {
  searchParams: Promise<{ todos?: string }>;
}) {
  const { todos } = await searchParams;
  const { supabase, despachoId } = await requerirModulo("cobros");
  const t = await getTranslations("cobros");
  const tModulo = await getTranslations("modulos.cobros");
  const formato = await getFormatter();

  const { data: saldos } = await supabase
    .from("saldos_clientes")
    .select("cliente_id, moneda, cargado, pagado, saldo")
    .eq("despacho_id", despachoId)
    .returns<Saldo[]>();
  const ids = [...new Set((saldos ?? []).map((s) => s.cliente_id))];
  const { data: personas } = ids.length
    ? await supabase
        .from("personas")
        .select("id, nombre")
        .in("id", ids)
        .returns<{ id: string; nombre: string }[]>()
    : { data: [] };
  const nombres = new Map((personas ?? []).map((p) => [p.id, p.nombre]));
  const filas = (saldos ?? [])
    .filter((s) => todos || Number(s.saldo) !== 0)
    .sort((a, b) => Number(b.saldo) - Number(a.saldo));
  const dinero = (monto: number, moneda: Moneda) =>
    formato.number(Number(monto), {
      style: "currency",
      currency: moneda,
      currencyDisplay: "narrowSymbol",
    });
  const totalPorMoneda = (["CRC", "USD"] as const)
    .map((m) => ({
      m,
      total:
        filas
          .filter((f) => f.moneda === m)
          .reduce((a, f) => a + Math.round(Number(f.saldo) * 100), 0) / 100,
    }))
    .filter((x) => x.total !== 0);

  return (
    <div className="max-w-5xl">
      <EncabezadoPagina
        titulo={tModulo("titulo")}
        descripcion={tModulo("descripcion")}
        acciones={
          <>
            <Link href="/cobros/calculadora" className={claseBotonSecundario}>
              {t("calculadora")}
            </Link>
            <Link href="/cobros/pago/nuevo" className={claseBotonSecundario}>
              {t("registrarPago")}
            </Link>
            <Link href="/cobros/cargo/nuevo" className={claseBotonPrimario}>
              {t("registrarCargo")}
            </Link>
          </>
        }
      />

      {totalPorMoneda.length > 0 ? (
        <dl className="mt-8 flex flex-wrap gap-x-12 gap-y-4">
          {totalPorMoneda.map(({ m, total }) => (
            <div key={m}>
              <dt className="text-tenue text-sm">{t("porCobrar", { moneda: m })}</dt>
              <dd className="text-3xl font-semibold tabular-nums">{dinero(total, m)}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <div className="mt-8 flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold">{t("saldosPorCliente")}</h2>
        <Link
          href={todos ? "/cobros" : "/cobros?todos=1"}
          className="text-acento text-sm hover:underline"
        >
          {todos ? t("soloPendientes") : t("verTodos")}
        </Link>
      </div>
      {filas.length === 0 ? (
        <Vacio texto={t("sinSaldos")} />
      ) : (
        <div className="relative mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead className="text-tenue border-regla border-b text-sm">
              <tr>
                <th scope="col" className="py-2 font-semibold">
                  {t("cliente")}
                </th>
                <th scope="col" className="hidden py-2 text-right font-semibold sm:table-cell">
                  {t("cargado")}
                </th>
                <th scope="col" className="hidden py-2 text-right font-semibold sm:table-cell">
                  {t("pagado")}
                </th>
                <th scope="col" className="py-2 text-right font-semibold">
                  {t("saldo")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-regla divide-y">
              {filas.map((s) => (
                <tr key={`${s.cliente_id}-${s.moneda}`}>
                  <td className="py-3">
                    <Link
                      href={`/cobros/clientes/${s.cliente_id}`}
                      className="text-acento hover:underline"
                    >
                      {nombres.get(s.cliente_id) ?? t("clienteDesconocido")}
                    </Link>
                  </td>
                  <td className="hidden py-3 text-right tabular-nums sm:table-cell">
                    {dinero(s.cargado, s.moneda)}
                  </td>
                  <td className="hidden py-3 text-right tabular-nums sm:table-cell">
                    {dinero(s.pagado, s.moneda)}
                  </td>
                  <td
                    className={`py-3 text-right font-semibold tabular-nums ${Number(s.saldo) > 0 ? "text-alerta" : Number(s.saldo) < 0 ? "text-exito" : ""}`}
                  >
                    {dinero(s.saldo, s.moneda)}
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
