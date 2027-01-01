import Link from "next/link";
import { getTranslations } from "next-intl/server";

export default async function NoEncontrado() {
  const t = await getTranslations("noEncontrado");

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center px-6">
      <p className="text-tenue font-medium tabular-nums">{t("codigo")}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("titulo")}</h1>
      <p className="text-tenue mt-3 text-lg">{t("descripcion")}</p>
      <p className="mt-8">
        <Link
          href="/escritorio"
          className="bg-tinta text-superficie rounded-control inline-flex min-h-11 items-center px-4 font-medium"
        >
          {t("volver")}
        </Link>
      </p>
    </main>
  );
}
