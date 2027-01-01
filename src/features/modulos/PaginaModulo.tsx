import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requerirModulo } from "@/features/cuentas/contexto";
import { ICONOS_MODULO } from "./iconos";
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
  const Icono = ICONOS_MODULO[id];

  return (
    <article>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t(`modulos.${id}.titulo`)}</h1>
        <p className="text-tenue mt-1.5 max-w-prose">{t(`modulos.${id}.descripcion`)}</p>
      </header>

      <div className="rounded-tarjeta ring-regla mt-6 flex min-h-80 flex-col items-center justify-center px-6 py-12 text-center ring-1 ring-inset">
        <span className="bg-superficie rounded-tarjeta shadow-control text-acento grid size-12 place-items-center">
          <Icono size={24} aria-hidden />
        </span>
        <p className="text-tenue mt-5">{t("pagina.disponibleEnFase", { fase })}</p>
      </div>
    </article>
  );
}
