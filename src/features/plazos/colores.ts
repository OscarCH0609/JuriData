/** Colores de las áreas de práctica. Son tokens de globals.css. */
export const COLORES_AREA = ["azul", "turquesa", "rosa", "ocre", "oliva"] as const;
export type ColorArea = (typeof COLORES_AREA)[number] | "pizarra";

/**
 * Asigna un color a cada área según su orden en el despacho. Así el color no
 * depende del nombre, que cada despacho edita. Sin área se usa pizarra.
 */
export function colorDeArea(areaId: string | null, areas: readonly { id: string }[]): ColorArea {
  const i = areas.findIndex((a) => a.id === areaId);
  return i < 0 ? "pizarra" : COLORES_AREA[i % COLORES_AREA.length]!;
}
