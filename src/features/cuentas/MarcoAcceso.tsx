import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { EnlaceVolver } from "@/components/ui/EnlaceVolver";
import { Marca } from "@/features/navegacion/Marca";

/**
 * Estructura compartida de las pantallas de acceso (ingresar, crear cuenta,
 * recuperar contraseña): un solo panel centrado con la marca y el formulario.
 */
export async function MarcoAcceso({
  titulo,
  descripcion,
  volver,
  children,
}: {
  titulo: string;
  descripcion?: string;
  /** Muestra la flecha de regreso a la pantalla de ingreso. */
  volver?: boolean;
  children: ReactNode;
}) {
  const t = await getTranslations("cuentas.ingresar");
  const tApp = await getTranslations("app");
  const tAcceso = await getTranslations("cuentas.acceso");
  const tLegal = await getTranslations("legal");

  return (
    <div className="bg-superficie sm:bg-fondo flex min-h-dvh flex-col items-center sm:justify-center sm:px-6 sm:py-12">
      <main className="bg-superficie sm:rounded-panel sm:shadow-panel flex w-full max-w-md flex-col px-6 py-10 sm:px-10">
        <Link href="/ingresar" aria-label={tApp("nombre")} className="-ml-1.5 self-start text-lg">
          <Marca />
        </Link>
        <p className="text-tenue mt-2 max-w-sm">{t("queEs")}</p>
        {volver ? (
          <div className="mt-8">
            <EnlaceVolver href="/ingresar" texto={tAcceso("volverIngresar")} />
          </div>
        ) : null}
        <h1
          className={`${volver ? "mt-4" : "mt-10"} text-2xl font-semibold tracking-tight text-balance`}
        >
          {titulo}
        </h1>
        {descripcion ? <p className="text-tenue mt-2">{descripcion}</p> : null}

        <div className="mt-8">{children}</div>

        <nav
          aria-label={tLegal("etiqueta")}
          className="text-tenue mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm"
        >
          <Link href="/privacidad" className="hover:underline">
            {tLegal("privacidad.titulo")}
          </Link>
          <Link href="/terminos" className="hover:underline">
            {tLegal("terminos.titulo")}
          </Link>
        </nav>
      </main>
    </div>
  );
}
