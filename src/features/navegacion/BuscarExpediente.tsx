"use client";

import { MagnifyingGlass } from "@phosphor-icons/react";
import Form from "next/form";
import { useTranslations } from "next-intl";
import { useId } from "react";

/** Buscador del menú: con el número exacto abre el expediente directamente. */
export function BuscarExpediente({ alBuscar }: { alBuscar?: () => void }) {
  const t = useTranslations("navegacion");
  const id = useId();
  return (
    <Form action="/expedientes" role="search" onSubmit={alBuscar} className="relative mb-3">
      <label htmlFor={id} className="sr-only">
        {t("buscarExpediente")}
      </label>
      <MagnifyingGlass
        size={16}
        aria-hidden
        className="text-tenue pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2"
      />
      <input
        id={id}
        name="numero"
        type="search"
        required
        autoComplete="off"
        placeholder={t("buscarExpediente")}
        className="bg-superficie shadow-control rounded-control placeholder:text-tenue min-h-11 w-full py-2 pr-2 pl-8 text-sm md:min-h-9"
      />
    </Form>
  );
}
