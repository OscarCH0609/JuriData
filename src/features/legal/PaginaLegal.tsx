import Link from "next/link";
import { getTranslations } from "next-intl/server";

interface Seccion {
  titulo: string;
  parrafos: string[];
}

/** Página legal (privacidad o términos) con el texto completo en messages/*.json. */
export async function PaginaLegal({ documento }: { documento: "privacidad" | "terminos" }) {
  const t = await getTranslations(`legal.${documento}`);
  const tLegal = await getTranslations("legal");
  const secciones = t.raw("secciones") as Seccion[];
  const contacto = process.env.NEXT_PUBLIC_CORREO_CONTACTO;

  return (
    <main className="mx-auto max-w-prose px-6 py-12">
      <Link href="/ingresar" className="text-acento text-sm hover:underline">
        {tLegal("volver")}
      </Link>
      <h1 className="mt-6 font-serif text-3xl leading-tight font-medium text-balance break-words hyphens-auto sm:text-4xl">
        {t("titulo")}
      </h1>
      <p className="text-sepia mt-2 text-sm">{tLegal("actualizado", { fecha: t("fecha") })}</p>
      <div className="mt-8 space-y-8">
        {secciones.map((s, i) => (
          <section key={s.titulo}>
            <h2 className="font-serif text-2xl font-medium break-words hyphens-auto">
              <span className="text-sepia mr-3 tabular-nums">{i + 1}</span>
              {s.titulo}
            </h2>
            {s.parrafos.map((p) => (
              <p key={p.slice(0, 40)} className="mt-3 leading-relaxed">
                {p}
              </p>
            ))}
          </section>
        ))}
        {contacto ? (
          <p className="border-regla border-t pt-6">
            {tLegal("contacto")}
            <a href={`mailto:${contacto}`} className="text-acento ml-1 hover:underline">
              {contacto}
            </a>
          </p>
        ) : null}
      </div>
    </main>
  );
}
