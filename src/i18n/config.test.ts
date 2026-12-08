import { describe, expect, it } from "vitest";
import { esIdioma, idiomaDelNavegador, resolverIdioma } from "./config";

describe("esIdioma", () => {
  it("acepta solo los idiomas soportados", () => {
    expect(esIdioma("es")).toBe(true);
    expect(esIdioma("en")).toBe(true);
    expect(esIdioma("fr")).toBe(false);
    expect(esIdioma("ES")).toBe(false);
    expect(esIdioma(undefined)).toBe(false);
  });
});

describe("idiomaDelNavegador", () => {
  it("toma el primer idioma soportado", () => {
    expect(idiomaDelNavegador("en-US,en;q=0.9")).toBe("en");
    expect(idiomaDelNavegador("es-CR,es;q=0.9,en;q=0.8")).toBe("es");
  });

  it("respeta la prioridad q aunque el orden sea otro", () => {
    expect(idiomaDelNavegador("es;q=0.5,en;q=0.9")).toBe("en");
  });

  it("salta idiomas no soportados", () => {
    expect(idiomaDelNavegador("fr-FR,fr;q=0.9,en;q=0.5")).toBe("en");
  });

  it("ignora idiomas con q=0", () => {
    expect(idiomaDelNavegador("en;q=0,es;q=0.1")).toBe("es");
  });

  it("devuelve undefined si no hay nada útil", () => {
    expect(idiomaDelNavegador(null)).toBeUndefined();
    expect(idiomaDelNavegador("")).toBeUndefined();
    expect(idiomaDelNavegador("de,fr")).toBeUndefined();
  });
});

describe("resolverIdioma", () => {
  it("la cookie gana sobre el navegador", () => {
    expect(resolverIdioma({ cookie: "es", acceptLanguage: "en-US" })).toBe("es");
    expect(resolverIdioma({ cookie: "en", acceptLanguage: "es-CR" })).toBe("en");
  });

  it("una cookie inválida se ignora", () => {
    expect(resolverIdioma({ cookie: "xx", acceptLanguage: "en" })).toBe("en");
  });

  it("sin cookie, sigue al navegador", () => {
    expect(resolverIdioma({ acceptLanguage: "en-GB" })).toBe("en");
  });

  it("sin cookie ni navegador soportado, usa español", () => {
    expect(resolverIdioma({})).toBe("es");
    expect(resolverIdioma({ acceptLanguage: "de-DE" })).toBe("es");
  });
});
