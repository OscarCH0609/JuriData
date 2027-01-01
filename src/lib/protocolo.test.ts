import { describe, expect, it } from "vitest";
import {
  claveQuincena,
  indicesPendientes,
  quincenaAnterior,
  quincenaDe,
  rangoQuincena,
  vencimientoIndice,
} from "./protocolo";

describe("índice notarial quincenal", () => {
  it("ubica una fecha en su quincena", () => {
    expect(quincenaDe("2027-02-15")).toEqual({ anio: 2027, mes: 2, quincena: 1 });
    expect(quincenaDe("2027-02-16")).toEqual({ anio: 2027, mes: 2, quincena: 2 });
  });

  it("la segunda quincena termina el último día del mes, incluido febrero bisiesto", () => {
    expect(rangoQuincena({ anio: 2027, mes: 2, quincena: 2 }).hasta).toBe("2027-02-28");
    expect(rangoQuincena({ anio: 2028, mes: 2, quincena: 2 }).hasta).toBe("2028-02-29");
  });

  it("vence cinco días hábiles después del cierre", () => {
    // Viernes 15 de enero de 2027 → lunes 18 … viernes 22.
    expect(vencimientoIndice({ anio: 2027, mes: 1, quincena: 1 })).toBe("2027-01-22");
  });

  it("salta feriados: la segunda quincena de diciembre cruza el 1 de enero", () => {
    // Jueves 31 dic 2026; 1 ene es feriado → 4, 5, 6, 7, 8 de enero.
    expect(vencimientoIndice({ anio: 2026, mes: 12, quincena: 2 })).toBe("2027-01-08");
  });

  it("retrocede de quincena cruzando el año", () => {
    expect(quincenaAnterior({ anio: 2027, mes: 1, quincena: 1 })).toEqual({
      anio: 2026,
      mes: 12,
      quincena: 2,
    });
  });

  it("lista las quincenas cerradas sin índice presentado", () => {
    const presentadas = new Set([claveQuincena({ anio: 2026, mes: 12, quincena: 1 })]);
    const pendientes = indicesPendientes("2026-12-30", presentadas, 3);
    expect(pendientes.map(claveQuincena)).toEqual(["2026-11-2", "2026-11-1"]);
  });
});
