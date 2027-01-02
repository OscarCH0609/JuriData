import { describe, expect, it } from "vitest";
import { esquemaFicha, esquemaPersona } from "@/features/clientes/esquema";
import { esquemaPlantilla } from "@/features/procesos/esquema";

// El navegador valida y transforma, y el servidor vuelve a validar ese
// resultado. Si la segunda validación no acepta lo que produjo la primera,
// el formulario falla al guardar aunque los datos estén bien.
describe("los esquemas aceptan su propio resultado", () => {
  it("persona con los campos opcionales vacíos", () => {
    const primera = esquemaPersona.parse({
      relacion: "cliente",
      tipo: "fisica",
      tipo_identificacion: null,
      identificacion: "",
      nombre: "Ana Rojas",
      telefono: "",
      correo: "",
      provincia: "",
      canton: "",
      distrito: "",
      direccion: "",
      ocupacion: "",
      notas: "",
      idioma: "es",
    });
    expect(primera.telefono).toBeNull();
    expect(esquemaPersona.parse(primera)).toEqual(primera);
  });

  it("plantilla sin área, honorarios ni plazos", () => {
    const primera = esquemaPlantilla.parse({
      nombre: "Proceso",
      descripcion: "",
      area_id: "",
      honorarios_sugeridos: "",
      etapas: [
        { nombre: "Sin plazo", plazo_dias: "", dias_habiles: true, tareas: "Una\nDos" },
        { nombre: "Con plazo", plazo_dias: "5", dias_habiles: true, tareas: "" },
      ],
      campos: [],
    });
    const segunda = esquemaPlantilla.parse(primera);
    expect(segunda).toEqual(primera);
    expect(segunda.honorarios_sugeridos).toBeNull();
    expect(segunda.etapas.map((e) => e.plazo_dias)).toEqual([null, 5]);
  });
});

describe("datos obligatorios de una persona", () => {
  const vacia = {
    relacion: "cliente",
    tipo: "fisica",
    tipo_identificacion: null,
    identificacion: "",
    nombre: "",
    telefono: "",
    estado_civil: "",
  };
  const faltan = (datos: object) =>
    [
      ...new Set(
        esquemaFicha.safeParse({ ...vacia, ...datos }).error?.issues.map((i) => i.path[0]),
      ),
    ].sort();

  it("de un cliente se avisan todos a la vez", () => {
    expect(faltan({})).toEqual([
      "estado_civil",
      "identificacion",
      "nombre",
      "telefono",
      "tipo_identificacion",
    ]);
  });
  it("una persona jurídica no tiene estado civil", () => {
    expect(faltan({ tipo: "juridica" })).not.toContain("estado_civil");
    const r = esquemaPersona.parse({
      ...vacia,
      nombre: "Empresa",
      tipo: "juridica",
      estado_civil: "casado",
    });
    expect(r.estado_civil).toBeNull();
  });
  it("de una contraparte basta el nombre", () => {
    expect(faltan({ relacion: "contraparte" })).toEqual(["nombre"]);
  });
  it("el formato de la cédula se revisa aunque falte el nombre", () => {
    expect(faltan({ tipo_identificacion: "cedula_fisica", identificacion: "12" })).toContain(
      "identificacion",
    );
  });
  it("la importación desde CSV solo exige el nombre", () => {
    expect(esquemaPersona.safeParse({ ...vacia, nombre: "Ana" }).success).toBe(true);
  });
});

it("una lista sin opciones no se puede guardar en una plantilla", () => {
  const r = esquemaPlantilla.safeParse({
    nombre: "P",
    etapas: [{ nombre: "E", tareas: "" }],
    campos: [{ etiqueta: "Lista", tipo: "lista", opciones: "", requerido: true }],
  });
  expect(r.error?.issues[0]?.path).toEqual(["campos", 0, "opciones"]);
});
