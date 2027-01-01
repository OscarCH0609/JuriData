import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { LineaDePlazos } from "@/features/plazos/LineaDePlazos";

// Página interna para revisar el sistema de diseño. En producción responde 404.
const TOKENS = [
  "fondo",
  "superficie",
  "tinta",
  "tenue",
  "acento",
  "exito",
  "alerta",
  "peligro",
  "regla",
  "azul",
  "turquesa",
  "rosa",
  "ocre",
  "oliva",
  "pizarra",
] as const;

// Días hábiles de marzo de 2027 y plazos ficticios para mostrar la línea.
const DIAS_EJEMPLO = [10, 11, 12, 15, 16, 17, 18, 19, 22];
const EJEMPLOS = [
  { clave: "prueba", titular: "Quesada Mora", color: "rosa", inicio: 0, fin: 2, estado: "vencido" },
  {
    clave: "prevencion",
    titular: "Rojas Méndez",
    color: "azul",
    inicio: 2,
    fin: 4,
    estado: "hoy",
  },
  {
    clave: "audiencia",
    titular: "Vargas Solís",
    color: "turquesa",
    inicio: 5,
    fin: 5,
    estado: "pendiente",
    cita: { momento: "09:00", tipo: "audiencia" },
  },
  {
    clave: "apelacion",
    titular: "Chaves Urbina",
    color: "azul",
    inicio: 2,
    fin: 6,
    estado: "pendiente",
  },
  {
    clave: "firma",
    titular: "Inversiones Tres Ríos",
    color: "ocre",
    inicio: 7,
    fin: 7,
    estado: "pendiente",
    cita: { momento: "14:00", tipo: "firma" },
  },
  {
    clave: "indice",
    titular: "Archivo Notarial",
    color: "ocre",
    inicio: 4,
    fin: 8,
    estado: "pendiente",
  },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("diseno");
  return { title: t("titulo") };
}

export default async function PaginaDiseno() {
  if (process.env.NODE_ENV === "production") notFound();
  const t = await getTranslations("diseno");
  const formato = await getFormatter();
  const dias = DIAS_EJEMPLO.map((dia) =>
    formato.dateTime(new Date(Date.UTC(2027, 2, dia)), {
      weekday: "short",
      day: "numeric",
      timeZone: "UTC",
    }),
  );

  return (
    <main className="bg-superficie mx-auto min-h-dvh max-w-6xl space-y-12 px-4 py-10 md:px-8">
      <header className="border-regla border-b pb-6">
        <h1 className="text-3xl font-semibold tracking-tight">{t("titulo")}</h1>
        <p className="text-tenue mt-3">{t("descripcion")}</p>
      </header>

      <section aria-labelledby="linea-plazos">
        <h2 id="linea-plazos" className="text-lg font-semibold">
          {t("lineaPlazos")}
        </h2>
        <p className="text-tenue mt-1 mb-4">{t("lineaPlazosNota")}</p>
        <LineaDePlazos
          dias={dias}
          hoy={4}
          filas={EJEMPLOS.map(({ clave, ...fila }) => ({
            ...fila,
            id: clave,
            actuacion: t(`ejemplos.${clave}`),
            fecha:
              fila.inicio === fila.fin
                ? dias[fila.fin]!
                : `${dias[fila.inicio]} – ${dias[fila.fin]}`,
          }))}
        />
      </section>

      <section aria-labelledby="colores">
        <h2 id="colores" className="text-lg font-semibold">
          {t("colores")}
        </h2>
        <ul className="divide-regla mt-4 divide-y">
          {TOKENS.map((token) => {
            // Nombre técnico de la variable CSS: no es texto de interfaz.
            const variable = `--color-${token}`;
            return (
              <li key={token} className="flex items-center gap-4 py-3">
                <span
                  className="border-regla rounded-control h-8 w-12 border"
                  style={{ backgroundColor: `var(${variable})` }}
                />
                <span className="flex-1">{t(`token.${token}`)}</span>
                <code className="text-tenue text-sm">{variable}</code>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="tipografia" className="space-y-3">
        <h2 id="tipografia" className="text-lg font-semibold">
          {t("tipografia")}
        </h2>
        <p className="text-2xl font-semibold tracking-tight">{t("titular")}</p>
        <p className="max-w-prose">{t("parrafo")}</p>
        <p className="text-2xl font-semibold tabular-nums">{t("cifras")}</p>
      </section>

      <section aria-labelledby="controles" className="space-y-4">
        <h2 id="controles" className="text-lg font-semibold">
          {t("controles")}
        </h2>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            className="bg-tinta text-superficie rounded-control min-h-11 px-4 font-medium"
          >
            {t("botonPrimario")}
          </button>
          <button
            type="button"
            className="bg-superficie rounded-control shadow-control min-h-11 px-4 font-medium"
          >
            {t("botonSecundario")}
          </button>
          <a href="#controles" className="text-acento font-semibold underline">
            {t("enlace")}
          </a>
        </div>
      </section>

      <section aria-labelledby="estados" className="space-y-2">
        <h2 id="estados" className="text-lg font-semibold">
          {t("estados")}
        </h2>
        <p className="text-exito font-semibold">{t("pagado")}</p>
        <p className="text-alerta font-semibold">{t("porVencer")}</p>
        <p className="text-peligro font-semibold">{t("vencido")}</p>
      </section>
    </main>
  );
}
