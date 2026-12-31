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
