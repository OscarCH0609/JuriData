import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

// Página interna para revisar el sistema de diseño. En producción responde 404.
const TOKENS = [
  "papel",
  "lomo",
  "tinta",
  "acento",
  "sepia",
  "exito",
  "alerta",
  "peligro",
  "regla",
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("diseno");
  return { title: t("titulo") };
}

export default async function PaginaDiseno() {
  if (process.env.NODE_ENV === "production") notFound();
  const t = await getTranslations("diseno");

  return (
    <main className="mx-auto max-w-4xl space-y-12 px-6 py-12">
      <header className="border-regla border-b pb-6">
        <h1 className="font-serif text-4xl font-medium">{t("titulo")}</h1>
        <p className="text-sepia mt-3">{t("descripcion")}</p>
      </header>

      <section aria-labelledby="colores">
        <h2 id="colores" className="font-serif text-2xl font-medium">
          {t("colores")}
        </h2>
        <ul className="divide-regla mt-4 divide-y">
          {TOKENS.map((token) => {
            // Nombre técnico de la variable CSS: no es texto de interfaz.
            const variable = `--color-${token}`;
            return (
              <li key={token} className="flex items-center gap-4 py-3">
                <span
                  className="border-regla rounded-control h-8 w-12 border"
                  style={{ backgroundColor: `var(${variable})` }}
                />
                <span className="flex-1">{t(`token.${token}`)}</span>
                <code className="text-sepia text-sm">{variable}</code>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="tipografia" className="space-y-3">
        <h2 id="tipografia" className="font-serif text-2xl font-medium">
          {t("tipografia")}
        </h2>
        <p className="font-serif text-3xl">{t("titular")}</p>
        <p className="max-w-prose">{t("parrafo")}</p>
        <p className="font-serif text-2xl tabular-nums">{t("cifras")}</p>
      </section>

      <section aria-labelledby="controles" className="space-y-4">
        <h2 id="controles" className="font-serif text-2xl font-medium">
          {t("controles")}
        </h2>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            className="bg-acento text-papel rounded-control px-4 py-2 font-semibold"
          >
            {t("botonPrimario")}
          </button>
          <button
            type="button"
            className="border-regla rounded-control border px-4 py-2 font-semibold"
          >
            {t("botonSecundario")}
          </button>
          <a href="#controles" className="text-acento font-semibold underline">
            {t("enlace")}
          </a>
        </div>
      </section>

      <section aria-labelledby="estados" className="space-y-2">
        <h2 id="estados" className="font-serif text-2xl font-medium">
          {t("estados")}
        </h2>
        <p className="text-exito font-semibold">{t("pagado")}</p>
        <p className="text-alerta font-semibold">{t("porVencer")}</p>
        <p className="text-peligro font-semibold">{t("vencido")}</p>
      </section>
    </main>
  );
}
