"use client";

import { useTranslations } from "next-intl";
import { useRef, type ReactNode } from "react";
import { EnlacesNavegacion } from "./EnlacesNavegacion";

/**
 * Menú para pantallas angostas. Usa <dialog> con showModal(): el navegador
 * atrapa el foco dentro del panel y lo cierra con Esc sin código extra.
 */
export function MenuMovil({ modulos, pie }: { modulos: string[]; pie?: ReactNode }) {
  const t = useTranslations("navegacion");
  const dialogo = useRef<HTMLDialogElement>(null);
  const cerrar = () => dialogo.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialogo.current?.showModal()}
        aria-haspopup="dialog"
        className="border-regla rounded-control border px-3 py-1.5 text-sm font-semibold"
      >
        {t("menu")}
      </button>

      <dialog
        ref={dialogo}
        aria-label={t("principal")}
        className="bg-lomo text-tinta m-0 h-dvh max-h-none w-72 max-w-[85vw] p-6 backdrop:bg-black/30"
      >
        <div className="flex h-full flex-col gap-6">
          <div className="flex items-center justify-between">
            <span className="font-serif text-2xl font-medium">{t("marca")}</span>
            <button
              type="button"
              onClick={cerrar}
              className="border-regla rounded-control border px-3 py-1.5 text-sm font-semibold"
            >
              {t("cerrarMenu")}
            </button>
          </div>
          <nav aria-label={t("principal")} className="flex flex-1 flex-col">
            <EnlacesNavegacion modulos={modulos} alNavegar={cerrar} />
          </nav>
          {pie}
        </div>
      </dialog>
    </>
  );
}
