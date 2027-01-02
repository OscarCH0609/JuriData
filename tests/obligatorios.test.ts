import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const archivos = readdirSync("src", { recursive: true, encoding: "utf8" })
  .filter((a) => a.endsWith(".tsx"))
  .map((a) => path.join("src", a));

/** El valor de un atributo booleano de JSX, o null si no está. */
const atributo = (jsx: string, nombre: string) =>
  jsx
    .match(new RegExp(`\\s${nombre}(=\\{[^}]*\\})?(?=[\\s/>])`))?.[0]
    .trim()
    .slice(nombre.length) ?? null;

// El asterisco (`requerido` en <Campo>) y la validación (`required` en el
// control) se escriben por separado: tienen que decir lo mismo.
describe("campos obligatorios", () => {
  for (const archivo of archivos) {
    const campos = readFileSync(archivo, "utf8").match(/<Campo\b[\s\S]*?<\/Campo>/g);
    if (!campos) continue;
    it(archivo, () => {
      for (const campo of campos) {
        const inicioControl = campo.search(/<(input|select|textarea)\b/);
        if (inicioControl < 0) continue;
        const etiqueta = atributo(campo.slice(0, inicioControl), "requerido");
        const control = atributo(campo.slice(inicioControl), "required");
        expect(control, campo.slice(0, 120)).toBe(etiqueta);
      }
    });
  }
});
