import { z } from "zod";
import { ESTADOS_CIVILES } from "@/lib/estadoCivil";
import { esIdentificacionValida, TIPOS_IDENTIFICACION } from "@/lib/identificacion";

// Aceptan null porque el formulario valida primero y envía al servidor el
// resultado ya transformado: validar dos veces tiene que dar lo mismo.
const opcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));

// Las reglas entre campos se revisan siempre, aunque falte otro dato: así la
// persona ve todos los avisos de una vez y no uno por intento.
const siempre = { when: ({ value }: { value: unknown }) => typeof value === "object" && !!value };

const base = z
  .object({
    relacion: z.enum(["cliente", "contraparte"]),
    tipo: z.enum(["fisica", "juridica"]),
    tipo_identificacion: z.enum(TIPOS_IDENTIFICACION).nullable(),
    identificacion: opcional(30),
    nombre: z.string().trim().min(1).max(300),
    telefono: opcional(30),
    correo: z
      .union([z.literal(""), z.email()])
      .nullish()
      .transform((v) => (v ? v : null)),
    provincia: opcional(50),
    canton: opcional(80),
    distrito: opcional(80),
    direccion: opcional(500),
    ocupacion: opcional(120),
    estado_civil: z
      .union([z.literal(""), z.enum(ESTADOS_CIVILES)])
      .nullish()
      .transform((v) => (v ? v : null)),
    notas: opcional(5000),
    idioma: z.enum(["es", "en"]).default("es"),
  })
  .refine(
    (d) =>
      !d.identificacion ||
      !d.tipo_identificacion ||
      esIdentificacionValida(d.tipo_identificacion, d.identificacion),
    { path: ["identificacion"], message: "formato", ...siempre },
  );

type Base = z.output<typeof base>;

/** Una persona jurídica no tiene estado civil. */
const sinEstadoCivilSiEsJuridica = (d: Base): Base =>
  d.tipo === "juridica" ? { ...d, estado_civil: null } : d;

/** Lo mínimo para guardar a alguien. La importación desde CSV usa este. */
export const esquemaPersona = base.transform(sinEstadoCivilSiEsJuridica);

const OBLIGATORIOS_CLIENTE = [
  "tipo_identificacion",
  "identificacion",
  "telefono",
  "estado_civil",
] as const;

/**
 * Datos que el formulario exige además del nombre. De una contraparte muchas
 * veces solo se conoce el nombre; de un cliente, el despacho necesita el resto.
 */
export function esObligatorio(
  campo: (typeof OBLIGATORIOS_CLIENTE)[number],
  persona: { relacion?: string; tipo?: string },
) {
  if (persona.relacion !== "cliente") return false;
  return campo !== "estado_civil" || persona.tipo === "fisica";
}

/** Esquema del formulario, compartido con el server action. */
export const esquemaFicha = OBLIGATORIOS_CLIENTE.reduce(
  (esquema, campo) =>
    esquema.refine((d) => !esObligatorio(campo, d) || Boolean(d[campo]), {
      path: [campo],
      message: "falta",
      ...siempre,
    }),
  base,
).transform(sinEstadoCivilSiEsJuridica);

export type EntradaPersona = z.input<typeof esquemaPersona>;
export type DatosPersona = z.output<typeof esquemaPersona>;
