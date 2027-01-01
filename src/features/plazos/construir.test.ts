import { describe, expect, it } from "vitest";
import { colorDeArea } from "./colores";
import { columnaDeFin, diasVisibles, posicionDePlazo } from "./construir";

describe("línea de plazos", () => {
  it("salta fines de semana y deja hoy después de los días pasados", () => {
    const dias = diasVisibles("2027-03-16", new Set());
    expect(dias.slice(0, 5)).toEqual([
      "2027-03-11",
      "2027-03-12",
      "2027-03-15",
      "2027-03-16",
      "2027-03-17",
    ]);
    expect(dias).toHaveLength(10);
  });

  it("salta feriados de ley y días inhábiles del despacho", () => {
    const dias = diasVisibles("2027-03-24", new Set(["2027-03-29"]));
    expect(dias).not.toContain("2027-03-25"); // Jueves Santo
    expect(dias).not.toContain("2027-03-26"); // Viernes Santo
    expect(dias).not.toContain("2027-03-29");
  });

  it("si hoy es inhábil no aparece", () => {
    const dias = diasVisibles("2027-03-20", new Set());
    expect(dias).not.toContain("2027-03-20");
    expect(dias).toHaveLength(9);
  });

  const dias = diasVisibles("2027-03-16", new Set());

  it("un vencimiento en sábado se dibuja el viernes anterior", () => {
    expect(dias[columnaDeFin("2027-03-20", dias)]).toBe("2027-03-19");
  });

  it("recorta lo que empezó antes y lo que venció antes de lo visible", () => {
    expect(posicionDePlazo({ inicio: "2027-02-01", vencimiento: "2027-03-16" }, dias)).toEqual({
      inicio: 0,
      fin: 3,
      empiezaAntes: true,
    });
    expect(posicionDePlazo({ inicio: "2027-02-01", vencimiento: "2027-02-10" }, dias)).toEqual({
      inicio: 0,
      fin: 0,
      empiezaAntes: true,
    });
  });

  it("sin fecha de inicio la barra ocupa solo el día del vencimiento", () => {
    const p = posicionDePlazo({ inicio: null, vencimiento: "2027-03-17" }, dias);
    expect(p.inicio).toBe(p.fin);
  });

  it("el color sigue el orden de las áreas y sin área es pizarra", () => {
    const areas = [{ id: "a" }, { id: "b" }];
    expect(colorDeArea("b", areas)).toBe("turquesa");
    expect(colorDeArea(null, areas)).toBe("pizarra");
  });
});
