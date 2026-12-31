import { describe, expect, it } from "vitest";
import { diasCuadricula, fechaLocal, horaLocal, inicioSemana, sumarMeses } from "./fechas";

describe("fechas de la agenda", () => {
  it("la semana empieza el lunes", () => {
    expect(inicioSemana("2026-12-30")).toBe("2026-12-28");
    expect(inicioSemana("2027-01-03")).toBe("2026-12-28"); // domingo
  });
  it("suma meses cruzando el año", () => {
    expect(sumarMeses("2026-12-15", 1)).toBe("2027-01-01");
    expect(sumarMeses("2027-01-10", -1)).toBe("2026-12-01");
  });
  it("la cuadrícula tiene 42 días y empieza en lunes", () => {
    const dias = diasCuadricula("2026-12-10");
    expect(dias).toHaveLength(42);
    expect(dias[0]).toBe("2026-11-30");
  });
  it("convierte UTC a hora de Costa Rica", () => {
    expect(fechaLocal("2026-12-31T03:30:00Z")).toBe("2026-12-30");
    expect(horaLocal("2026-12-31T03:30:00Z")).toBe("21:30");
  });
});
