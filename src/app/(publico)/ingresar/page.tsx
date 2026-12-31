import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { claseBotonPrimario } from "@/components/ui/clases";
import { Mensaje } from "@/components/ui/Mensaje";
import { ingresarConGoogle } from "@/features/cuentas/acciones";
import { FormularioCorreo } from "@/features/cuentas/FormularioCorreo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("cuentas.ingresar");
  return { title: t("titulo") };
}

export default async function PaginaIngresar({
  searchParams,
}: {
  searchParams: Promise<{ siguiente?: string; error?: string }>;
}) {
  const { siguiente, error } = await searchParams;
  const t = await getTranslations("cuentas.ingresar");
  const tApp = await getTranslations("app");
  const tLegal = await getTranslations("legal");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
      <p className="font-serif text-3xl font-medium">{tApp("nombre")}</p>
      <h1 className="mt-10 font-serif text-4xl leading-tight font-medium">{t("titulo")}</h1>
      <p className="text-sepia mt-3 text-lg">{t("descripcion")}</p>

      <form action={ingresarConGoogle} className="mt-8">
        <input type="hidden" name="siguiente" value={siguiente ?? "/escritorio"} />
        <button type="submit" className={`${claseBotonPrimario} w-full py-3`}>
          {t("continuarConGoogle")}
        </button>
      </form>
      {error ? (
        <div className="mt-4">
          <Mensaje tipo="error" texto={t("error")} />
        </div>
      ) : null}

      <p className="text-sepia mt-6 text-sm">{t("aviso")}</p>

      {process.env.NODE_ENV !== "production" ? <FormularioCorreo /> : null}

      <nav aria-label={tLegal("etiqueta")} className="text-sepia mt-10 flex gap-6 text-sm">
        <Link href="/privacidad" className="hover:underline">
          {tLegal("privacidad.titulo")}
        </Link>
        <Link href="/terminos" className="hover:underline">
          {tLegal("terminos.titulo")}
        </Link>
      </nav>
    </main>
  );
}
