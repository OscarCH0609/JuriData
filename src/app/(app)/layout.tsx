import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { SelectorIdioma } from "@/features/idioma/SelectorIdioma";
import { EnlacesNavegacion } from "@/features/navegacion/EnlacesNavegacion";
import { Marca } from "@/features/navegacion/Marca";
import { MenuMovil } from "@/features/navegacion/MenuMovil";

export default async function LayoutApp({ children }: { children: ReactNode }) {
  const t = await getTranslations("navegacion");

  return (
    <>
      <a
        href="#contenido"
        className="bg-acento text-superficie rounded-control sr-only px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
      >
        {t("saltarAlContenido")}
      </a>

      <div className="md:grid md:min-h-dvh md:grid-cols-[14.75rem_minmax(0,1fr)]">
        {/* Barra lateral (pantallas medianas y grandes) */}
        <aside className="hidden md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:gap-5 md:overflow-y-auto md:px-3 md:py-4">
          <Marca />
          <nav aria-label={t("principal")} className="flex flex-1 flex-col">
            <EnlacesNavegacion />
          </nav>
          <div className="px-2">
            <SelectorIdioma />
          </div>
        </aside>

        {/* Encabezado en pantallas angostas */}
        <header className="flex items-center justify-between px-3 py-2.5 md:hidden">
          <Marca />
          <MenuMovil />
        </header>

        <main
          id="contenido"
          tabIndex={-1}
          className="bg-superficie rounded-panel shadow-panel mx-1 mb-1 min-h-[calc(100dvh-4rem)] overflow-hidden outline-none md:my-2 md:mr-2 md:ml-0 md:min-h-[calc(100dvh-1rem)]"
        >
          {children}
        </main>
      </div>
    </>
  );
}
