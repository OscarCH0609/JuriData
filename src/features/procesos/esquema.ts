import { z } from "zod";

// El formulario valida primero y envía al servidor el resultado ya transformado,
// así que los vacíos llegan como null. Hay que aceptarlo antes de `z.coerce`,
// que convertiría null en 0 (un plazo vacío pasaría a ser de 0 días).

export const esquemaEtapa = z.object({
  nombre: z.string().trim().min(1).max(200),
  descripcion: z.string().trim().max(1000).optional().default(""),
  plazo_dias: z
    .union([z.literal(""), z.null(), z.coerce.number().int().min(0).max(3650)])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  dias_habiles: z.boolean().default(true),
  // En el formulario las tareas se escriben una por línea.
  tareas: z
    .union([z.array(z.string()), z.string()])
    .transform((v) => (Array.isArray(v) ? v : v.split("\n")))
    .transform((v) =>
      v
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 50),
    ),
});

export const esquemaCampo = z
  .object({
    etiqueta: z.string().trim().min(1).max(100),
    tipo: z.enum(["texto", "numero", "fecha", "lista"]),
    opciones: z
      .union([z.array(z.string()), z.string()])
      .transform((v) => (Array.isArray(v) ? v : v.split("\n")))
      .transform((v) =>
        v
          .map((x) => x.trim())
          .filter(Boolean)
          .slice(0, 50),
      ),
    requerido: z.boolean().default(false),
  })
  // Una lista sin opciones no se podría llenar.
  .refine((c) => c.tipo !== "lista" || c.opciones.length > 0, { path: ["opciones"] });

export const esquemaPlantilla = z.object({
  nombre: z.string().trim().min(1).max(200),
  descripcion: z.string().trim().max(2000).optional().default(""),
  area_id: z
    .string()
    .nullish()
    .transform((v) => (v ? v : null))
    .pipe(z.uuid().nullable()),
  honorarios_sugeridos: z
    .union([z.literal(""), z.null(), z.coerce.number().min(0).max(999_999_999_999)])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  etapas: z.array(esquemaEtapa).min(1).max(40),
  campos: z.array(esquemaCampo).max(30).default([]),
});

export type EntradaPlantilla = z.input<typeof esquemaPlantilla>;
export type DatosPlantilla = z.output<typeof esquemaPlantilla>;

/** Etapa tal como se guarda en la base (jsonb) y se copia a los expedientes. */
export interface EtapaGuardada {
  nombre: string;
  descripcion?: string;
  plazo_dias?: number | null;
  dias_habiles: boolean;
  tareas: string[];
}

export interface CampoGuardado {
  clave: string;
  etiqueta: string;
  tipo: "texto" | "numero" | "fecha" | "lista";
  opciones: string[];
  requerido: boolean;
}

export interface Plantilla {
  id: string;
  familia_id: string;
  version: number;
  area_id: string | null;
  nombre: string;
  descripcion: string | null;
  honorarios_sugeridos: number | null;
  etapas: EtapaGuardada[];
  campos: CampoGuardado[];
  archivada: boolean;
  creado_en: string;
}

/** Clave estable para un campo personalizado a partir de su etiqueta. */
export function claveCampo(etiqueta: string, indice: number) {
  const base = etiqueta
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 40);
  return base || `campo_${indice + 1}`;
}
