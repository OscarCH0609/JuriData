import { z } from "zod";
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

/** Esquema compartido por el formulario (cliente) y el server action (servidor). */
export const esquemaPersona = z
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
    notas: opcional(5000),
    idioma: z.enum(["es", "en"]).default("es"),
  })
  .superRefine((datos, ctx) => {
    if (
      datos.identificacion &&
      datos.tipo_identificacion &&
      !esIdentificacionValida(datos.tipo_identificacion, datos.identificacion)
    ) {
      ctx.addIssue({ code: "custom", path: ["identificacion"], message: "formato" });
    }
  });

export type EntradaPersona = z.input<typeof esquemaPersona>;
export type DatosPersona = z.output<typeof esquemaPersona>;
