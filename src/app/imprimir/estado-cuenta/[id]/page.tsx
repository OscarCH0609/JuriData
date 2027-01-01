import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { BotonImprimir } from "@/features/cobros/BotonImprimir";
import { obtenerEstadoCuenta } from "@/features/cobros/consultas";
import { TablaEstadoCuenta } from "@/features/cobros/TablaEstadoCuenta";
import { requerirModulo } from "@/features/cuentas/contexto";
import { hoyCostaRica } from "@/lib/plazos";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("estadoCuenta");
  return { title: t("titulo") };
}

/**
 * Estado de cuenta para imprimir o guardar como PDF desde el navegador.
 * Sale en el idioma del cliente (personas.idioma), no en el de quien lo genera.
 * Se usa la impresión del navegador en vez de una librería de PDF: no agrega
 * dependencias, respeta las tipografías y funciona igual en cualquier equipo.
 */
export default async function PaginaImprimirEstadoCuenta({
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
  const { supabase, despacho } = await requerirModulo("cobros");

  const { data: cliente } = await supabase
    .from("personas")
    .select("id, nombre, identificacion, idioma")
    .eq("id", id)
    .maybeSingle<{
      id: string;
      nombre: string;
      identificacion: string | null;
      idioma: "es" | "en";
    }>();
  if (!cliente) notFound();
  const { data: exp } = expedienteId
    ? await supabase
        .from("expedientes")
        .select("numero, titulo")
        .eq("id", expedienteId)
        .maybeSingle<{ numero: string; titulo: string }>()
    : { data: null };

  const locale = cliente.idioma;
  const t = await getTranslations({ locale, namespace: "estadoCuenta" });
  const tApp = await getTranslations("estadoCuenta");
  const formato = await getFormatter({ locale });
  const { movimientos, monedas, saldos } = await obtenerEstadoCuenta(id, expedienteId);
  const hoy = hoyCostaRica();

  return (
    <div
      lang={locale}
      className="bg-superficie mx-auto min-h-dvh max-w-[52rem] px-5 py-10 sm:px-8 print:max-w-none print:p-0"
    >
      <div className="mb-8 flex items-center justify-between gap-4 print:hidden">
        <Link href={`/cobros/clientes/${id}`} className="text-acento hover:underline">
          {tApp("volver")}
        </Link>
        <BotonImprimir texto={tApp("imprimirOGuardar")} />
      </div>

      <header className="border-tinta flex flex-wrap items-start justify-between gap-6 border-b-2 pb-6">
        <div>
          <p className="text-lg font-semibold">{despacho.nombre}</p>
          <p className="text-tenue mt-1 text-sm whitespace-pre-line">
            {[despacho.cedula_juridica, despacho.direccion, despacho.telefono, despacho.correo]
              .filter(Boolean)
              .join("\n")}
          </p>
        </div>
        <div className="text-right">
          <h1 className="text-2xl font-semibold tracking-tight">{t("titulo")}</h1>
          <p className="text-tenue mt-1 text-sm tabular-nums">
            {t("emitido", {
              fecha: formato.dateTime(new Date(`${hoy}T12:00:00Z`), {
                dateStyle: "long",
                timeZone: "UTC",
              }),
            })}
          </p>
        </div>
      </header>

      <section className="mt-6 grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
        <p className="text-tenue">{t("cliente")}</p>
        <p className="font-semibold">{cliente.nombre}</p>
        {cliente.identificacion ? (
          <>
            <p className="text-tenue">{t("identificacion")}</p>
            <p className="tabular-nums">{cliente.identificacion}</p>
          </>
        ) : null}
        {exp ? (
          <>
            <p className="text-tenue">{t("expediente")}</p>
            <p>
              <span className="tabular-nums">{exp.numero}</span>
              <span className="ml-3">{exp.titulo}</span>
            </p>
          </>
        ) : null}
      </section>

      {movimientos.length === 0 ? <p className="text-tenue mt-8">{t("sinMovimientos")}</p> : null}
      {monedas.map((m) => (
        <section key={m} className="mt-8 break-inside-avoid">
          <h2 className="text-base font-semibold">{t(`moneda.${m}`)}</h2>
          <div className="relative mt-2 overflow-x-auto print:overflow-visible">
            <TablaEstadoCuenta movimientos={movimientos} moneda={m} locale={locale} />
          </div>
          <p className="border-tinta mt-2 flex justify-end gap-6 border-t-2 pt-2">
            <span>{saldos[m] >= 0 ? t("saldoPendiente") : t("saldoAFavor")}</span>
            <span className="text-xl font-semibold tabular-nums">
              {formato.number(Math.abs(saldos[m]), {
                style: "currency",
                currency: m,
                currencyDisplay: "narrowSymbol",
              })}
            </span>
          </p>
        </section>
      ))}

      <footer className="text-tenue mt-12 text-xs">
        <p>{t("pie")}</p>
      </footer>
    </div>
  );
}
