import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { Calculadora } from "@/features/agenda/Calculadora";
import { requerirModulo } from "@/features/cuentas/contexto";
import { hoyCostaRica } from "@/lib/plazos";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("agenda");
  return { title: t("calculadora") };
}

export default async function PaginaCalculadora() {
  await requerirModulo("agenda");
  const t = await getTranslations("agenda");
  const tc = await getTranslations("agenda.calculadoraPagina");
  return (
    <div className="max-w-3xl">
      <EncabezadoPagina titulo={t("calculadora")} descripcion={tc("descripcion")} />
      <div className="mt-8">
        <Calculadora hoy={hoyCostaRica()} />
      </div>
    </div>
  );
}
