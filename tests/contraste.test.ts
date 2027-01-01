import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Lee los tokens de color directamente de globals.css, para que la prueba
// siempre verifique los valores reales del sistema de diseño.
const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const tokens = Object.fromEntries(
  [...css.matchAll(/--color-([a-z]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]),
) as Record<string, string>;

function luminancia(hex: string): number {
  const canales = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = canales.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** Relación de contraste WCAG 2.x entre dos colores. */
function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro! + 0.05) / (oscuro! + 0.05);
}

// Pares texto/fondo que usa la interfaz. AA exige 4.5:1 para texto normal.
const PARES: [texto: string, fondo: string][] = [
  ["tinta", "superficie"],
  ["tinta", "fondo"],
  ["tenue", "superficie"],
  ["tenue", "fondo"],
  ["acento", "superficie"],
  ["acento", "fondo"],
  ["exito", "superficie"],
  ["exito", "fondo"],
  ["alerta", "superficie"],
  ["alerta", "fondo"],
  ["peligro", "superficie"],
  ["peligro", "fondo"],
  ["oliva", "superficie"],
  ["oliva", "fondo"],
  ["superficie", "oliva"],
  ["pizarra", "superficie"],
  ["pizarra", "fondo"],
  ["superficie", "pizarra"],
  ["azul", "superficie"],
  ["azul", "fondo"],
  ["turquesa", "superficie"],
  ["turquesa", "fondo"],
  ["rosa", "superficie"],
  ["rosa", "fondo"],
  ["ocre", "superficie"],
  ["ocre", "fondo"],
  ["superficie", "tinta"],
  ["superficie", "acento"],
  ["superficie", "peligro"],
  ["superficie", "turquesa"],
  ["superficie", "rosa"],
  ["superficie", "ocre"],
];

describe("contraste AA de los tokens de color", () => {
  it("encuentra todos los tokens en globals.css", () => {
    for (const [texto, fondo] of PARES) {
      expect(tokens[texto], texto).toMatch(/^#/);
      expect(tokens[fondo], fondo).toMatch(/^#/);
    }
  });

  it.each(PARES)("%s sobre %s cumple 4.5:1", (texto, fondo) => {
    const relacion = contraste(tokens[texto]!, tokens[fondo]!);
    expect(relacion, `${texto} sobre ${fondo}: ${relacion.toFixed(2)}:1`).toBeGreaterThanOrEqual(
      4.5,
    );
  });
});
