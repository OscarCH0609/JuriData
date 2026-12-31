import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { claseEnlace } from "@/components/ui/clases";
import { FormularioRecuperar } from "@/features/cuentas/FormulariosAcceso";
import { MarcoAcceso } from "@/features/cuentas/MarcoAcceso";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("cuentas.acceso");
  return { title: t("tituloRecuperar") };
}

export default async function PaginaRecuperar() {
  const t = await getTranslations("cuentas.acceso");
  return (
    <MarcoAcceso titulo={t("tituloRecuperar")} descripcion={t("descripcionRecuperar")}>
      <FormularioRecuperar />
      <p className="mt-8">
        <Link href="/ingresar" className={claseEnlace}>
          {t("volverIngresar")}
        </Link>
      </p>
    </MarcoAcceso>
  );
}
