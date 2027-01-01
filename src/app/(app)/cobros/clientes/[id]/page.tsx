import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { claseBotonPrimario, claseBotonSecundario } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { Vacio } from "@/components/ui/Vacio";
import { eliminarMovimiento } from "@/features/cobros/acciones";
import { obtenerEstadoCuenta } from "@/features/cobros/consultas";
import { TablaEstadoCuenta } from "@/features/cobros/TablaEstadoCuenta";
import { requerirModulo } from "@/features/cuentas/contexto";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("estadoCuenta");
  return { title: t("titulo") };
}

export default async function PaginaEstadoCuenta({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ expediente?: string }>;
}) {
  const { id } = await params;
  const { expediente } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const expedienteId = expediente && /^[0-9a-f-]{36}$/i.test(expediente) ? expediente : null;
  const { supabase, esAdmin } = await requerirModulo("cobros");
  const t = await getTranslations("estadoCuenta");
  const tc = await getTranslations("cobros");
  const formato = await getFormatter();

  const [{ data: cliente }, { data: expedientes }] = await Promise.all([
    supabase
      .from("personas")
      .select("id, nombre")
      .eq("id", id)
      .maybeSingle<{ id: string; nombre: string }>(),
    supabase
      .from("expedientes")
      .select("id, numero, titulo")
      .eq("cliente_id", id)
      .order("creado_en", { ascending: false })
      .returns<{ id: string; numero: string; titulo: string }[]>(),
  ]);
  if (!cliente) notFound();
  const { movimientos, monedas, saldos } = await obtenerEstadoCuenta(id, expedienteId);
  const sufijo = expedienteId ? `&expediente=${expedienteId}` : "";

  return (
    <div className="max-w-5xl">
      <EncabezadoPagina
        titulo={cliente.nombre}
        descripcion={t("titulo")}
        acciones={
          <>
            <Link
              href={`/imprimir/estado-cuenta/${id}${expedienteId ? `?expediente=${expedienteId}` : ""}`}
              className={claseBotonSecundario}
            >
              {t("imprimir")}
            </Link>
            <Link
              href={`/cobros/pago/nuevo?cliente=${id}${sufijo}`}
              className={claseBotonSecundario}
            >
              {tc("registrarPago")}
            </Link>
            <Link
              href={`/cobros/cargo/nuevo?cliente=${id}${sufijo}`}
              className={claseBotonPrimario}
            >
              {tc("registrarCargo")}
            </Link>
          </>
        }
      />

      {(expedientes ?? []).length > 0 ? (
        <nav aria-label={t("filtrarExpediente")} className="mt-6">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <li>
              <Link
                href={`/cobros/clientes/${id}`}
                aria-current={!expedienteId ? "page" : undefined}
                className={
                  !expedienteId
                    ? "text-acento font-semibold underline underline-offset-4"
                    : "hover:underline"
                }
              >
                {t("todosLosExpedientes")}
              </Link>
            </li>
            {(expedientes ?? []).map((x) => (
              <li key={x.id}>
                <Link
                  href={`/cobros/clientes/${id}?expediente=${x.id}`}
                  aria-current={expedienteId === x.id ? "page" : undefined}
                  className={
                    expedienteId === x.id
                      ? "text-acento font-semibold underline underline-offset-4"
                      : "hover:underline"
                  }
                >
                  {x.numero}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      {movimientos.length === 0 ? (
        <Vacio texto={t("sinMovimientos")} />
      ) : (
        monedas.map((m) => (
          <section key={m} className="mt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 className="text-lg font-semibold">{t(`moneda.${m}`)}</h2>
              <p>
                <span className="text-tenue mr-3 text-sm">{t("saldoActual")}</span>
                <span className="text-2xl font-semibold tabular-nums">
                  {formato.number(saldos[m], {
                    style: "currency",
                    currency: m,
                    currencyDisplay: "narrowSymbol",
                  })}
                </span>
              </p>
            </div>
            <div className="relative mt-3 overflow-x-auto">
              <TablaEstadoCuenta
                movimientos={movimientos}
                moneda={m}
                acciones={
                  esAdmin
                    ? (mov) => (
                        <form action={eliminarMovimiento}>
                          <input type="hidden" name="id" value={mov.id} />
                          <input type="hidden" name="tabla" value={mov.tabla} />
                          <button type="submit" className="text-peligro text-xs hover:underline">
                            {t("anular")}
                          </button>
                        </form>
                      )
                    : undefined
                }
              />
            </div>
          </section>
        ))
      )}
    </div>
  );
}
