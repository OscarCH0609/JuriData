// Idiomas de la interfaz y cómo se elige el idioma de cada request.
// Este archivo no depende de Next.js, para poder probarlo con Vitest.

export const IDIOMAS = ["es", "en"] as const;
export type Idioma = (typeof IDIOMAS)[number];

export const IDIOMA_POR_DEFECTO: Idioma = "es";

/** Cookie que guarda la preferencia de idioma (la misma que usa next-intl). */
export const COOKIE_IDIOMA = "NEXT_LOCALE";

export function esIdioma(valor: unknown): valor is Idioma {
  return typeof valor === "string" && (IDIOMAS as readonly string[]).includes(valor);
}

/**
 * Lee un encabezado Accept-Language (por ejemplo "en-US,en;q=0.9,es;q=0.8")
 * y devuelve el primer idioma soportado según su prioridad `q`.
 */
export function idiomaDelNavegador(acceptLanguage: string | null | undefined): Idioma | undefined {
  if (!acceptLanguage) return undefined;

  const preferencias = acceptLanguage
    .split(",")
    .map((parte, posicion) => {
      const [etiqueta = "", ...parametros] = parte.trim().split(";");
      const q = parametros
        .map((p) => p.trim())
        .find((p) => p.startsWith("q="))
        ?.slice(2);
      const peso = q === undefined ? 1 : Number.parseFloat(q);
      return {
        idioma: etiqueta.toLowerCase().split("-")[0],
        peso: Number.isNaN(peso) ? 0 : peso,
        posicion,
      };
    })
    .filter((p) => p.peso > 0)
    .sort((a, b) => b.peso - a.peso || a.posicion - b.posicion);

  return preferencias.map((p) => p.idioma).find(esIdioma);
}

/**
 * Prioridad del idioma: cookie NEXT_LOCALE → idioma del navegador → español.
 * En la fase 1 se antepone la preferencia guardada en el perfil del usuario.
 */
export function resolverIdioma(fuentes: {
  cookie?: string | null;
  acceptLanguage?: string | null;
}): Idioma {
  if (esIdioma(fuentes.cookie)) return fuentes.cookie;
  return idiomaDelNavegador(fuentes.acceptLanguage) ?? IDIOMA_POR_DEFECTO;
}
