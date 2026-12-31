import { describe, expect, it } from "vitest";
import { csvAObjetos, leerCsv } from "./csv";

describe("leerCsv", () => {
  it("lee comas, comillas y saltos de línea dentro de comillas", () => {
    expect(leerCsv('a,b\n"x, y","línea\nnueva"\n')).toEqual([
      ["a", "b"],
      ["x, y", "línea\nnueva"],
    ]);
  });

  it("detecta punto y coma y comillas escapadas", () => {
    expect(leerCsv('nombre;nota\r\nAna;"dijo ""hola"""')).toEqual([
      ["nombre", "nota"],
      ["Ana", 'dijo "hola"'],
    ]);
  });

  it("normaliza los encabezados", () => {
    expect(
      csvAObjetos([
        ["Identificación", "Teléfono"],
        ["1", "2"],
      ]),
    ).toEqual([{ identificacion: "1", telefono: "2" }]);
  });
});

describe("escribirCsv", async () => {
  const { escribirCsv } = await import("./csv");
  it("agrega BOM, usa punto y coma y escapa comillas", () => {
    const csv = escribirCsv([
      ["Mes", "Monto"],
      ['Dice "hola"; adiós', 1500.5],
    ]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"Dice ""hola""; adiós";1500.5');
  });
  it("neutraliza fórmulas", () => {
    expect(escribirCsv([["=SUM(A1)"]])).toContain("'=SUM(A1)");
  });
  it("es legible de vuelta", () => {
    const filas = [
      ["a;b", "c"],
      ["1", "2"],
    ];
    expect(leerCsv(escribirCsv(filas).slice(1))).toEqual(filas);
  });
});
