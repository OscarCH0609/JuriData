import { describe, expect, it } from "vitest";
import {
  deducirTipo,
  esIdentificacionValida,
  formatearIdentificacion,
  limpiarIdentificacion,
} from "./identificacion";

describe("identificaciones de Costa Rica", () => {
  it("limpia guiones y espacios", () => {
    expect(limpiarIdentificacion(" 1-1234-0567 ")).toBe("112340567");
  });

  it("valida cédulas físicas de 9 dígitos", () => {
    expect(esIdentificacionValida("cedula_fisica", "1-1234-0567")).toBe(true);
    expect(esIdentificacionValida("cedula_fisica", "0-1234-0567")).toBe(false);
    expect(esIdentificacionValida("cedula_fisica", "1-1234-056")).toBe(false);
  });

  it("valida cédulas jurídicas que empiezan con 2, 3 o 4", () => {
    expect(esIdentificacionValida("cedula_juridica", "3-101-456789")).toBe(true);
    expect(esIdentificacionValida("cedula_juridica", "4-000-042139")).toBe(true);
    expect(esIdentificacionValida("cedula_juridica", "5-101-456789")).toBe(false);
  });

  it("valida DIMEX de 11 o 12 dígitos", () => {
    expect(esIdentificacionValida("dimex", "15580012345")).toBe(true);
    expect(esIdentificacionValida("dimex", "155800123456")).toBe(true);
    expect(esIdentificacionValida("dimex", "1558001234")).toBe(false);
  });

  it("deduce el tipo por la forma del número", () => {
    expect(deducirTipo("112340567")).toBe("cedula_fisica");
    expect(deducirTipo("3101456789")).toBe("cedula_juridica");
    expect(deducirTipo("5101456789")).toBe("nite");
    expect(deducirTipo("155800123456")).toBe("dimex");
    expect(deducirTipo("ABC")).toBeNull();
  });

  it("da formato de lectura", () => {
    expect(formatearIdentificacion("cedula_fisica", "112340567")).toBe("1-1234-0567");
    expect(formatearIdentificacion("cedula_juridica", "3101456789")).toBe("3-101-456789");
  });
});
