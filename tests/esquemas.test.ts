import { describe, expect, it } from "vitest";
import { esquemaPersona } from "@/features/clientes/esquema";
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
