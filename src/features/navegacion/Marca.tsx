import { useTranslations } from "next-intl";

/** Marca de la app: inicial en un cuadro oscuro y el nombre. */
export function Marca() {
  const t = useTranslations("navegacion");
  const nombre = t("marca");

  return (
    <p className="flex items-center gap-2.5 px-1.5 font-semibold tracking-tight">
      <span
        aria-hidden
        className="bg-tinta text-superficie rounded-control grid size-7 place-items-center text-sm font-bold"
      >
        {nombre.charAt(0)}
      </span>
      {nombre}
    </p>
  );
}
