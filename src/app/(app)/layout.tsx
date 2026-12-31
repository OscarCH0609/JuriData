import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { obtenerContexto, puedeVer } from "@/features/cuentas/contexto";
import { MenuUsuario } from "@/features/cuentas/MenuUsuario";
import { MODULOS } from "@/features/modulos/modulos";
import { EnlacesNavegacion } from "@/features/navegacion/EnlacesNavegacion";
import { MenuMovil } from "@/features/navegacion/MenuMovil";

export default async function LayoutApp({ children }: { children: ReactNode }) {
  const t = await getTranslations("navegacion");
  const { perfil, membresia, despacho } = await obtenerContexto();

  // El protocolo notarial solo aparece si el perfil indica que ejerce como notario.
  const modulos = MODULOS.filter(
    (m) => puedeVer(membresia, m.id) && (m.id !== "protocolo" || perfil.es_notario),
  ).map((m) => m.id as string);

  const usuario = (
    <MenuUsuario nombre={perfil.nombre || perfil.correo} despacho={despacho.nombre} />
  );

  return (
    <>
      <a
        href="#contenido"
        className="bg-acento text-papel rounded-control sr-only px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
      >
        {t("saltarAlContenido")}
      </a>

      <div className="md:grid md:min-h-dvh md:grid-cols-[16rem_1fr]">
        {/* Barra lateral tipo lomo (pantallas medianas y grandes) */}
        <aside className="bg-lomo border-regla hidden border-r md:flex md:flex-col md:gap-8 md:px-6 md:py-8">
          <p className="pl-4 font-serif text-2xl font-medium">{t("marca")}</p>
          <nav aria-label={t("principal")} className="flex flex-1 flex-col">
            <EnlacesNavegacion modulos={modulos} />
          </nav>
          {usuario}
        </aside>

        {/* Encabezado en pantallas angostas */}
        <header className="bg-lomo border-regla flex items-center justify-between border-b px-4 py-3 md:hidden">
          <p className="font-serif text-xl font-medium">{t("marca")}</p>
          <MenuMovil modulos={modulos} pie={usuario} />
        </header>

        <main id="contenido" tabIndex={-1} className="px-6 py-10 outline-none md:px-12 md:py-14">
          {children}
        </main>
      </div>
    </>
  );
}
