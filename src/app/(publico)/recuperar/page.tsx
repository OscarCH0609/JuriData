import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { FormularioRecuperar } from "@/features/cuentas/FormulariosAcceso";
import { MarcoAcceso } from "@/features/cuentas/MarcoAcceso";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("cuentas.acceso");
  return { title: t("tituloRecuperar") };
}

export default async function PaginaRecuperar() {
  const t = await getTranslations("cuentas.acceso");
  return (
    <MarcoAcceso volver titulo={t("tituloRecuperar")} descripcion={t("descripcionRecuperar")}>
      <FormularioRecuperar />
    </MarcoAcceso>
  );
}
