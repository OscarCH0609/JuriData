"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

const SECCIONES = [
  { id: "preferencias", ruta: "/configuracion", soloAdmin: false },
  { id: "perfil", ruta: "/configuracion/perfil", soloAdmin: false },
  { id: "despacho", ruta: "/configuracion/despacho", soloAdmin: true },
  { id: "equipo", ruta: "/configuracion/equipo", soloAdmin: true },
  { id: "areas", ruta: "/configuracion/areas", soloAdmin: true },
  { id: "diasInhabiles", ruta: "/configuracion/dias-inhabiles", soloAdmin: true },
  { id: "tarifas", ruta: "/configuracion/tarifas", soloAdmin: true },
  { id: "integraciones", ruta: "/configuracion/integraciones", soloAdmin: false },
] as const;

/** Secciones de Configuración. Las de administración se ocultan a los asistentes. */
export function SubnavConfiguracion({
  esAdmin,
  disponibles,
}: {
  esAdmin: boolean;
  disponibles: string[];
}) {
  const t = useTranslations("configuracion.secciones");
  const ruta = usePathname();

  return (
    <nav aria-label={t("etiqueta")} className="mt-6">
      <ul className="border-regla flex flex-wrap gap-x-5 gap-y-2 border-b text-sm">
        {SECCIONES.filter((s) => (esAdmin || !s.soloAdmin) && disponibles.includes(s.id)).map(
          (s) => {
            const activa = ruta === s.ruta;
            return (
              <li key={s.id}>
                <Link
                  href={s.ruta}
                  aria-current={activa ? "page" : undefined}
                  className={
                    activa
                      ? "border-acento text-acento -mb-px block border-b-2 pb-2 font-semibold"
                      : "text-tinta hover:border-tenue -mb-px block border-b-2 border-transparent pb-2"
                  }
                >
                  {t(s.id)}
                </Link>
              </li>
            );
          },
        )}
      </ul>
    </nav>
  );
}
