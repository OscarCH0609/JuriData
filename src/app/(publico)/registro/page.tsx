import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { claseEnlace } from "@/components/ui/clases";
import { FormularioRegistro } from "@/features/cuentas/FormulariosAcceso";
import { MarcoAcceso } from "@/features/cuentas/MarcoAcceso";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("cuentas.acceso");
  return { title: t("tituloRegistro") };
}

export default async function PaginaRegistro() {
  const t = await getTranslations("cuentas.acceso");
  return (
    <MarcoAcceso titulo={t("tituloRegistro")} descripcion={t("descripcionRegistro")}>
      <FormularioRegistro />
      <p className="mt-8">
        {t("conCuenta")}{" "}
        <Link href="/ingresar" className={claseEnlace}>
          {t("ingresar")}
        </Link>
      </p>
    </MarcoAcceso>
  );
}
