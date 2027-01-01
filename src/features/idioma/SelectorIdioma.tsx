"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { IDIOMAS, type Idioma } from "@/i18n/config";
import { cambiarIdioma } from "./acciones";

/**
 * Selector temporal de idioma. En la fase 1 se muda a
 * Configuración → Preferencias y también guarda la preferencia en el perfil.
 */
export function SelectorIdioma() {
  const t = useTranslations("idioma");
  const idiomaActual = useLocale() as Idioma;
  const [pendiente, iniciarTransicion] = useTransition();

  return (
    <div role="group" aria-label={t("etiqueta")} className="flex items-center justify-between">
      <span className="text-tenue text-sm">{t("etiqueta")}</span>
      <div className="bg-tinta/6 rounded-control flex p-0.5">
        {IDIOMAS.map((idioma) => {
          const activo = idioma === idiomaActual;
          return (
            <button
              key={idioma}
              type="button"
              lang={idioma}
              aria-pressed={activo}
              aria-label={t(`nombre.${idioma}`)}
              disabled={pendiente}
              onClick={() => {
                if (!activo) iniciarTransicion(() => cambiarIdioma(idioma));
              }}
              className={
                activo
                  ? "bg-superficie text-tinta shadow-control rounded-md px-2.5 py-1 text-xs font-semibold"
                  : "text-tenue hover:text-tinta rounded-md px-2.5 py-1 text-xs font-semibold disabled:opacity-60"
              }
            >
              {t(`corto.${idioma}`)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
