import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { ImportarCsv } from "@/features/clientes/ImportarCsv";
import { requerirModulo } from "@/features/cuentas/contexto";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("clientes");
  return { title: t("importar") };
}

export default async function PaginaImportar() {
  await requerirModulo("clientes");
  const t = await getTranslations("clientes");
  return (
    <div className="max-w-4xl">
      <EncabezadoPagina titulo={t("importar")} />
      <div className="mt-8">
        <ImportarCsv />
      </div>
    </div>
  );
}
