// Clases compartidas de los controles del sistema de diseño.
// Alto mínimo de 40 px (objetivo táctil), estados hover y active discretos y
// transición corta solo si la persona no pidió reducir el movimiento.
const baseBoton =
  "rounded-control inline-flex min-h-10 items-center justify-center gap-2 px-3.5 py-2 text-sm font-medium motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-60";

export const claseBotonPrimario = `${baseBoton} bg-tinta text-superficie hover:bg-tinta/85 active:bg-tinta/75`;
export const claseBotonSecundario = `${baseBoton} shadow-control text-tinta bg-superficie hover:bg-fondo active:bg-regla/60`;
export const claseBotonPeligro =
  "text-peligro hover:bg-peligro/8 rounded-control inline-flex min-h-10 items-center justify-center px-3 py-1.5 text-sm font-medium motion-safe:transition-colors disabled:opacity-60";
export const claseEnlace =
  "text-acento underline decoration-acento/40 underline-offset-[3px] hover:decoration-acento";
export const claseControl =
  "border-tenue/40 bg-superficie text-tinta rounded-control min-h-10 w-full border px-3 py-2 placeholder:text-tenue hover:border-tenue/70 motion-safe:transition-colors aria-invalid:border-peligro disabled:bg-fondo disabled:text-tenue";
export const claseEtiqueta = "text-tinta block text-sm font-medium";
export const claseAyuda = "text-tenue mt-1 text-sm";
export const claseError = "text-peligro mt-1 text-sm";
