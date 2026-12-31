"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { CONFIGURACION, MODULOS } from "@/features/modulos/modulos";

function Enlace({
  ruta,
  texto,
  alNavegar,
}: {
  ruta: string;
  texto: string;
  alNavegar?: () => void;
}) {
  const rutaActual = usePathname();
  const activo = rutaActual === ruta || rutaActual.startsWith(`${ruta}/`);

  return (
    <Link
      href={ruta}
      onClick={alNavegar}
      aria-current={activo ? "page" : undefined}
      className={
        activo
          ? "border-acento text-acento block border-l-2 py-1.5 pl-4 font-semibold"
          : "text-tinta hover:border-sepia block border-l-2 border-transparent py-1.5 pl-4"
      }
    >
      {texto}
    </Link>
  );
}

/** Lista de módulos de la barra lateral. Se usa en escritorio y en el menú móvil. */
export function EnlacesNavegacion({
  modulos,
  alNavegar,
}: {
  modulos: string[];
  alNavegar?: () => void;
}) {
  const t = useTranslations("modulos");

  return (
    <div className="flex flex-1 flex-col justify-between gap-8">
      <ul className="space-y-0.5">
        {MODULOS.filter((m) => modulos.includes(m.id)).map((modulo) => (
          <li key={modulo.id}>
            <Enlace ruta={modulo.ruta} texto={t(`${modulo.id}.titulo`)} alNavegar={alNavegar} />
          </li>
        ))}
      </ul>
      <ul className="border-regla border-t pt-4">
        <li>
          <Enlace
            ruta={CONFIGURACION.ruta}
            texto={t(`${CONFIGURACION.id}.titulo`)}
            alNavegar={alNavegar}
          />
        </li>
      </ul>
    </div>
  );
}
