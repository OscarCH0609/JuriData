"use client";

import type { Icon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { BuscarExpediente } from "./BuscarExpediente";
import { ICONOS_MODULO } from "@/features/modulos/iconos";
import { CONFIGURACION, MODULOS } from "@/features/modulos/modulos";

function Enlace({
  ruta,
  texto,
  icono: Icono,
  alNavegar,
}: {
  ruta: string;
  texto: string;
  icono: Icon;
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
          ? "bg-superficie text-tinta rounded-control shadow-control flex min-h-11 items-center gap-2.5 px-2.5 text-sm font-medium md:min-h-9"
          : "text-tinta/85 hover:bg-tinta/5 rounded-control flex min-h-11 items-center gap-2.5 px-2.5 text-sm font-medium transition-colors md:min-h-9"
      }
    >
      <Icono size={18} aria-hidden className={activo ? "text-acento" : "text-tenue"} />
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
      <div>
        {modulos.includes("expedientes") ? <BuscarExpediente alBuscar={alNavegar} /> : null}
        <ul className="space-y-0.5">
          {MODULOS.filter((m) => modulos.includes(m.id)).map((modulo) => (
            <li key={modulo.id}>
              <Enlace
                ruta={modulo.ruta}
                texto={t(`${modulo.id}.titulo`)}
                icono={ICONOS_MODULO[modulo.id]}
                alNavegar={alNavegar}
              />
            </li>
          ))}
        </ul>
      </div>
      <ul>
        <li>
          <Enlace
            ruta={CONFIGURACION.ruta}
            texto={t(`${CONFIGURACION.id}.titulo`)}
            icono={ICONOS_MODULO[CONFIGURACION.id]}
            alNavegar={alNavegar}
          />
        </li>
      </ul>
    </div>
  );
}
