import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { claseEnlace } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { CalculadoraTarifas } from "@/features/cobros/CalculadoraTarifas";
import { requerirModulo } from "@/features/cuentas/contexto";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("cobros");
  return { title: t("calculadora") };
}

export default async function PaginaCalculadoraTarifas() {
  const { supabase, despachoId, esAdmin } = await requerirModulo("cobros");
  const t = await getTranslations("cobros");
  const tc = await getTranslations("cobros.calculadoraPagina");
  const { data: tablas } = await supabase
    .from("tablas_tarifas")
    .select("id, nombre, tipo")
    .eq("despacho_id", despachoId)
    .eq("activa", true)
    .order("tipo")
    .order("nombre")
    .returns<{ id: string; nombre: string; tipo: string }[]>();

  return (
    <div className="max-w-3xl">
      <EncabezadoPagina titulo={t("calculadora")} descripcion={tc("descripcion")} />
      <div className="mt-8">
        {(tablas ?? []).length === 0 ? (
          <p className="text-tenue">
            {tc("sinTablas")}
            {esAdmin ? (
              <Link href="/configuracion/tarifas" className={`${claseEnlace} ml-1`}>
                {tc("configurarTablas")}
              </Link>
            ) : null}
          </p>
        ) : (
          <CalculadoraTarifas tablas={tablas ?? []} />
        )}
      </div>
    </div>
  );
}
