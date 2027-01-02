import { expect, it } from "vitest";
import { leerEstadoCivil } from "./estadoCivil";

it.each([
  ["Soltera", "soltero"],
  ["CASADO/A", "casado"],
  ["divorciado (a)", "divorciado"],
  ["Viuda ", "viudo"],
  ["Unión libre", "union_de_hecho"],
  ["Unión de hecho", "union_de_hecho"],
  ["", ""],
  ["no sé", "no se"],
])("%s → %s", (texto, esperado) => expect(leerEstadoCivil(texto)).toBe(esperado));
