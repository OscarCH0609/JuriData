import { describe, expect, it } from "vitest";
import enJson from "../messages/en.json";
import esJson from "../messages/es.json";

// Los arreglos (por ejemplo, las secciones de los textos legales) se recorren
// por índice: legal.privacidad.secciones.0.titulo.
type Arbol = { [clave: string]: string | Arbol } | Arbol[];
const es = esJson as unknown as Arbol;
const en = enJson as unknown as Arbol;

/** Aplana {"a": {"b": "x"}} en [["a.b", "x"]]. */
function hojas(arbol: Arbol, prefijo = ""): [string, string][] {
  return Object.entries(arbol).flatMap(([clave, valor]) => {
    const ruta = prefijo ? `${prefijo}.${clave}` : clave;
    return typeof valor === "string" ? [[ruta, valor] as [string, string]] : hojas(valor, ruta);
  });
}

const claves = (arbol: Arbol) =>
  hojas(arbol)
    .map(([clave]) => clave)
    .sort();

describe("traducciones", () => {
  it("español e inglés tienen exactamente las mismas claves", () => {
    const enEs = claves(es);
    const enEn = claves(en);

    const faltanEnIngles = enEs.filter((c) => !enEn.includes(c));
    const faltanEnEspanol = enEn.filter((c) => !enEs.includes(c));

    expect(faltanEnIngles, "claves que faltan en messages/en.json").toEqual([]);
    expect(faltanEnEspanol, "claves que faltan en messages/es.json").toEqual([]);
  });

  it.each([
    ["es", es],
    ["en", en],
  ])("ningún texto de %s está vacío", (_idioma, mensajes) => {
    const vacios = hojas(mensajes)
      .filter(([, valor]) => valor.trim() === "")
      .map(([clave]) => clave);
    expect(vacios).toEqual([]);
  });

  it("los dos idiomas usan las mismas variables en cada texto", () => {
    // Solo nombres de variable ({nombre} o {dias, plural, …}), no el texto de las ramas del plural.
    const variables = (texto: string) =>
      [...texto.matchAll(/\{(\w+)\s*[},]/g)].map((m) => m[1]).sort();
    const textosEn = new Map(hojas(en));

    const distintas = hojas(es)
      .filter(([clave, texto]) => {
        const traduccion = textosEn.get(clave);
        return traduccion !== undefined && variables(texto).join() !== variables(traduccion).join();
      })
      .map(([clave]) => clave);

    expect(distintas).toEqual([]);
  });
});
