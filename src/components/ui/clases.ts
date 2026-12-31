// Clases compartidas de los controles del sistema de diseño editorial.
// Alto mínimo de 40 px (objetivo táctil), estados hover y active discretos y
// transición corta solo si la persona no pidió reducir el movimiento.
const baseBoton =
  "rounded-control inline-flex min-h-10 items-center justify-center gap-2 px-4 py-2 font-semibold motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-60";

export const claseBotonPrimario = `${baseBoton} bg-acento text-papel hover:bg-[#1A2D49] active:bg-[#142339]`;
export const claseBotonSecundario = `${baseBoton} border-regla text-tinta bg-papel hover:bg-lomo hover:border-sepia/50 active:bg-regla/60 border`;
export const claseBotonPeligro =
  "text-peligro hover:bg-peligro/8 rounded-control inline-flex min-h-9 items-center justify-center px-3 py-1.5 text-sm font-semibold motion-safe:transition-colors disabled:opacity-60";
export const claseEnlace =
  "text-acento underline decoration-acento/40 underline-offset-[3px] hover:decoration-acento";
export const claseControl =
  "border-regla bg-papel text-tinta rounded-control min-h-10 w-full border px-3 py-2 placeholder:text-sepia/70 hover:border-sepia/50 motion-safe:transition-colors aria-invalid:border-peligro disabled:bg-lomo disabled:text-sepia";
export const claseEtiqueta = "text-tinta block text-sm font-semibold";
export const claseAyuda = "text-sepia mt-1 text-sm";
export const claseError = "text-peligro mt-1 text-sm";
