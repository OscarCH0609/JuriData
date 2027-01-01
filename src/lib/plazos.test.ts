import { describe, expect, it } from "vitest";
import {
  diasHasta,
  domingoDePascua,
  esInhabil,
  estadoPlazo,
  feriadosCostaRica,
  hoyCostaRica,
  sumarPlazo,
} from "./plazos";

describe("domingo de Pascua", () => {
  it.each([
    [2024, "2024-03-31"],
    [2025, "2025-04-20"],
    [2026, "2026-04-05"],
    [2027, "2027-03-28"],
  ])("en %i cae el %s", (anio, fecha) => {
    expect(domingoDePascua(anio)).toBe(fecha);
  });
});

describe("feriados de Costa Rica", () => {
  it("incluye Jueves y Viernes Santo de 2026", () => {
    const f = feriadosCostaRica(2026).map((x) => x.fecha);
    expect(f).toContain("2026-04-02");
    expect(f).toContain("2026-04-03");
    expect(f).toHaveLength(12);
  });

  it("marca fines de semana, feriados y días extra como inhábiles", () => {
    expect(esInhabil("2026-12-26")).toBe(true); // sábado
    expect(esInhabil("2026-12-25")).toBe(true); // Navidad
    expect(esInhabil("2026-12-28")).toBe(false); // lunes
    expect(esInhabil("2026-12-28", new Set(["2026-12-28"]))).toBe(true);
  });
});

describe("sumarPlazo", () => {
  it("no cuenta el día de inicio y salta el fin de semana", () => {
    // viernes 2026-12-04 + 3 hábiles → lunes 7, martes 8, miércoles 9
    expect(sumarPlazo("2026-12-04", 3, true)).toBe("2026-12-09");
  });

  it("salta Semana Santa", () => {
    // miércoles 2026-04-01 + 1 hábil: jueves 2 y viernes 3 son feriados → lunes 6
    expect(sumarPlazo("2026-04-01", 1, true)).toBe("2026-04-06");
  });

  it("cruza el cambio de año saltando Navidad, Año Nuevo y fines de semana", () => {
    // jueves 2026-12-24 + 5 hábiles: 28, 29, 30, 31 dic y lunes 4 ene (1 ene feriado)
    expect(sumarPlazo("2026-12-24", 5, true)).toBe("2027-01-04");
  });

  it("respeta los días inhábiles del despacho (vacaciones colectivas)", () => {
    const vacaciones = new Set(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31"]);
    expect(sumarPlazo("2026-12-24", 1, true, vacaciones)).toBe("2027-01-04");
  });

  it("en días naturales corre al siguiente hábil si vence en inhábil", () => {
    // 2026-12-15 + 10 naturales = 25 dic (Navidad) → lunes 28 (26 y 27 son fin de semana)
    expect(sumarPlazo("2026-12-15", 10, false)).toBe("2026-12-28");
    expect(sumarPlazo("2026-12-01", 30, false)).toBe("2026-12-31");
  });

  it("un plazo de cero días vence el mismo día", () => {
    expect(sumarPlazo("2026-12-09", 0, true)).toBe("2026-12-09");
  });
});

describe("utilidades", () => {
  it("cuenta días hasta una fecha", () => {
    expect(diasHasta("2027-01-01", "2026-12-30")).toBe(2);
    expect(diasHasta("2026-12-29", "2026-12-30")).toBe(-1);
  });

  it("clasifica el estado del plazo", () => {
    expect(estadoPlazo("2026-12-29", "2026-12-30")).toBe("vencido");
    expect(estadoPlazo("2027-01-01", "2026-12-30")).toBe("porVencer");
    expect(estadoPlazo("2027-01-10", "2026-12-30")).toBe("aTiempo");
  });

  it("calcula el día en Costa Rica (UTC−6)", () => {
    expect(hoyCostaRica(new Date("2026-12-31T03:00:00Z"))).toBe("2026-12-30");
    expect(hoyCostaRica(new Date("2026-12-31T07:00:00Z"))).toBe("2026-12-31");
  });
});
