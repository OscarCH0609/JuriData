"use client";

import { List, X } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { SelectorIdioma } from "@/features/idioma/SelectorIdioma";
import { EnlacesNavegacion } from "./EnlacesNavegacion";
import { Marca } from "./Marca";

/**
 * Menú para pantallas angostas. Usa <dialog> con showModal(): el navegador
 * atrapa el foco dentro del panel y lo cierra con Esc sin código extra.
 */
export function MenuMovil() {
  const t = useTranslations("navegacion");
  const dialogo = useRef<HTMLDialogElement>(null);
  const cerrar = () => dialogo.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialogo.current?.showModal()}
        aria-haspopup="dialog"
        className="bg-superficie rounded-control shadow-control flex min-h-11 items-center gap-2 px-3.5 text-sm font-medium"
      >
        <List size={18} aria-hidden />
        {t("menu")}
      </button>

      <dialog
        ref={dialogo}
        aria-label={t("principal")}
        className="bg-fondo text-tinta m-0 h-dvh max-h-none w-72 max-w-[85vw] px-3 py-4 backdrop:bg-black/30"
      >
        <div className="flex h-full flex-col gap-6">
          <div className="flex items-center justify-between">
            <Marca />
            <button
              type="button"
              onClick={cerrar}
              aria-label={t("cerrarMenu")}
              className="rounded-control hover:bg-tinta/5 grid size-11 place-items-center"
            >
              <X size={18} aria-hidden />
            </button>
          </div>
          <nav aria-label={t("principal")} className="flex flex-1 flex-col">
            <EnlacesNavegacion alNavegar={cerrar} />
          </nav>
          <div className="px-2">
            <SelectorIdioma />
          </div>
        </div>
      </dialog>
    </>
  );
}
