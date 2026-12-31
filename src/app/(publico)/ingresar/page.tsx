import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { claseBotonPrimario } from "@/components/ui/clases";
import { Mensaje } from "@/components/ui/Mensaje";
import { ingresarConGoogle } from "@/features/cuentas/acciones";
import { FormularioCorreo } from "@/features/cuentas/FormularioCorreo";
import { MuestraLegajo } from "@/features/cuentas/MuestraLegajo";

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
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-6 py-16 lg:max-w-lg lg:px-16">
        <p className="font-serif text-3xl font-medium">{tApp("nombre")}</p>
        <p className="text-sepia mt-2 max-w-sm">{t("queEs")}</p>
        <h1 className="mt-12 font-serif text-3xl leading-tight font-medium text-balance sm:text-4xl">
          {t("titulo")}
        </h1>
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

        <nav
          aria-label={tLegal("etiqueta")}
          className="text-sepia mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm"
        >
          <Link href="/privacidad" className="hover:underline">
            {tLegal("privacidad.titulo")}
          </Link>
          <Link href="/terminos" className="hover:underline">
            {tLegal("terminos.titulo")}
          </Link>
        </nav>
      </main>
      <aside
        aria-label={t("muestra.etiqueta")}
        className="bg-lomo border-regla hidden items-center justify-center border-l px-12 py-16 lg:flex"
      >
        <MuestraLegajo />
      </aside>
    </div>
  );
}
