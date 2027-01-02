import { describe, expect, it } from "vitest";
import { limpiarNumero, normalizarNombre, normalizarNumero, paraFiltro } from "./texto";

describe("número de expediente", () => {
  it("mayúsculas y espacios no hacen distinto un número", () => {
    expect(normalizarNumero(" exp - 2026-001 ")).toBe("EXP-2026-001");
    expect(normalizarNumero("24-000123-0641-la")).toBe(normalizarNumero("24-000123-0641-LA "));
  });
  it("los guiones sí: 1-11 y 11-1 son números distintos", () => {
    expect(normalizarNumero("1-11")).not.toBe(normalizarNumero("11-1"));
  });
  it("se guarda legible", () => {
    expect(limpiarNumero("  lab   15 ")).toBe("LAB 15");
  });
});

it("la búsqueda ignora tildes y no deja pasar caracteres de filtro", () => {
  expect(normalizarNombre("Ñúñez Solís")).toBe("nunez solis");
  expect(paraFiltro('a%,b(c)"d')).toBe("a  b c  d");
});
