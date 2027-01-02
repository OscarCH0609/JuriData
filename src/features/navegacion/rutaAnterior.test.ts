import { describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import es from "../../../messages/es.json";
import { rutaAnterior } from "./rutaAnterior";

const TODOS = ["escritorio", "clientes", "procesos", "expedientes", "agenda", "cobros", "reportes"];
const ID = "0b9c1f0e-1111-4222-8333-444455556666";
const desde = (ruta: string, modulos = TODOS, anio?: string) =>
  rutaAnterior(ruta, { modulos, anio });

describe("rutaAnterior", () => {
  it("el escritorio y las rutas desconocidas no tienen flecha", () => {
    expect(desde("/escritorio")).toBeNull();
    expect(desde("/no-existe")).toBeNull();
  });

  it.each([
    ["/clientes", "/escritorio"],
    ["/configuracion", "/escritorio"],
    ["/clientes/nuevo", "/clientes"],
    [`/clientes/${ID}`, "/clientes"],
    [`/clientes/${ID}/editar`, `/clientes/${ID}`],
    [`/procesos/${ID}/editar`, `/procesos/${ID}`],
    [`/expedientes/${ID}`, "/expedientes"],
    [`/cobros/clientes/${ID}`, "/cobros"],
    ["/cobros/cargo/nuevo", "/cobros"],
    [`/cobros/acuerdos/${ID}`, `/expedientes/${ID}`],
    ["/protocolo/indice", "/protocolo"],
    ["/configuracion/equipo", "/configuracion"],
  ])("%s vuelve a %s", (actual, anterior) => {
    const resultado = desde(actual);
    expect(resultado?.ruta).toBe(anterior);
    expect(es.navegacion.volver).toHaveProperty(resultado!.clave);
    expect(en.navegacion.volver).toHaveProperty(resultado!.clave);
  });

  it("no lleva al escritorio a quien no tiene acceso", () => {
    expect(desde("/agenda", ["agenda"])).toBeNull();
    expect(desde("/agenda/nuevo", ["agenda"])?.ruta).toBe("/agenda");
  });

  it("los gastos conservan el año", () => {
    expect(desde("/reportes/gastos", TODOS, "2025")?.ruta).toBe("/reportes?anio=2025");
  });
});
