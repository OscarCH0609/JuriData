import Link from "next/link";
import { getTranslations } from "next-intl/server";

export default async function NoEncontrado() {
  const t = await getTranslations("noEncontrado");

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6">
      <p className="text-sepia font-serif tabular-nums">{t("codigo")}</p>
      <h1 className="mt-2 font-serif text-4xl font-medium">{t("titulo")}</h1>
      <p className="text-sepia mt-3 text-lg">{t("descripcion")}</p>
      <p className="mt-8">
        <Link href="/escritorio" className="text-acento font-semibold underline">
          {t("volver")}
        </Link>
      </p>
    </main>
  );
}
