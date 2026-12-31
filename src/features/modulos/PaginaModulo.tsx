import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requerirModulo } from "@/features/cuentas/contexto";
import { buscarModulo, type IdModulo } from "./modulos";

/** Metadatos de la página (título de la pestaña) en el idioma activo. */
export function metadatosDeModulo(id: IdModulo) {
  return async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations(`modulos.${id}`);
    return { title: t("titulo") };
  };
}

/** Página vacía de un módulo que todavía no está implementado. */
export async function PaginaModulo({ id }: { id: IdModulo }) {
  await requerirModulo(id);
  const t = await getTranslations();
  const { fase } = buscarModulo(id);

  return (
    <article className="max-w-3xl">
      <header className="border-regla border-b pb-6">
        <h1 className="font-serif text-4xl leading-tight font-medium">
          {t(`modulos.${id}.titulo`)}
        </h1>
        <p className="text-sepia mt-3 max-w-prose text-lg">{t(`modulos.${id}.descripcion`)}</p>
      </header>

      <div className="mt-6 grid grid-cols-[5rem_1fr] gap-x-6 gap-y-1">
        <p className="text-sepia font-serif text-sm tabular-nums">{t("pagina.folio", { fase })}</p>
        <p className="text-tinta">{t("pagina.disponibleEnFase", { fase })}</p>
      </div>
    </article>
  );
}
