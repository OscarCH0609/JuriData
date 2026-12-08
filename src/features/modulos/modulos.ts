// Módulos de la app, en el orden de la barra lateral.
// `fase` indica en qué fase del roadmap se implementa cada uno.

export const MODULOS = [
  { id: "escritorio", ruta: "/escritorio", fase: 6 },
  { id: "clientes", ruta: "/clientes", fase: 2 },
  { id: "procesos", ruta: "/procesos", fase: 2 },
  { id: "expedientes", ruta: "/expedientes", fase: 3 },
  { id: "agenda", ruta: "/agenda", fase: 3 },
  { id: "cobros", ruta: "/cobros", fase: 5 },
  { id: "reportes", ruta: "/reportes", fase: 5 },
  { id: "protocolo", ruta: "/protocolo", fase: 6 },
] as const;

export const CONFIGURACION = { id: "configuracion", ruta: "/configuracion", fase: 1 } as const;

export type IdModulo = (typeof MODULOS)[number]["id"] | typeof CONFIGURACION.id;

export function buscarModulo(id: IdModulo) {
  return id === CONFIGURACION.id ? CONFIGURACION : MODULOS.find((m) => m.id === id)!;
}
