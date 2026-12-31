import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { MuestraLegajo } from "./MuestraLegajo";

/**
 * Estructura compartida de las pantallas de acceso (ingresar, crear cuenta,
 * recuperar contraseña): formulario a la izquierda y, en pantallas anchas, el
 * legajo de ejemplo a la derecha.
 */
export async function MarcoAcceso({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion?: string;
  children: ReactNode;
}) {
  const t = await getTranslations("cuentas.ingresar");
  const tApp = await getTranslations("app");
  const tLegal = await getTranslations("legal");

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-6 py-16 lg:max-w-lg lg:px-16">
        <Link href="/ingresar" className="self-start font-serif text-3xl font-medium">
          {tApp("nombre")}
        </Link>
        <p className="text-sepia mt-2 max-w-sm">{t("queEs")}</p>
        <h1 className="mt-12 font-serif text-3xl leading-tight font-medium text-balance sm:text-4xl">
          {titulo}
        </h1>
        {descripcion ? <p className="text-sepia mt-3 text-lg">{descripcion}</p> : null}

        <div className="mt-8">{children}</div>

        <nav
          aria-label={tLegal("etiqueta")}
          className="text-sepia mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm"
        >
          <Link href="/privacidad" className="hover:underline">
            {tLegal("privacidad.titulo")}
          </Link>
          <Link href="/terminos" className="hover:underline">
            {tLegal("terminos.titulo")}
          </Link>
        </nav>
      </main>
      <aside
        aria-label={t("muestra.etiqueta")}
        className="bg-lomo border-regla hidden items-center justify-center border-l px-12 py-16 lg:flex"
      >
        <MuestraLegajo />
      </aside>
    </div>
  );
}
