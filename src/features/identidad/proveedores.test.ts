import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { nombrePropio, proveedorHacienda } = await import("./proveedores");

describe("nombrePropio", () => {
  it("convierte mayúsculas a nombre propio", () => {
    expect(nombrePropio("MARIA FERNANDA ROJAS VINDAS")).toBe("Maria Fernanda Rojas Vindas");
  });
  it("deja en minúscula las partículas", () => {
    expect(nombrePropio("ANA DE LA O Y CASTRO")).toBe("Ana de la O y Castro");
  });
});

describe("proveedorHacienda", () => {
  it("no consulta números con formato inválido", async () => {
    const espia = vi.spyOn(globalThis, "fetch");
    expect(await proveedorHacienda.consultar("abc")).toBeNull();
    expect(espia).not.toHaveBeenCalled();
    espia.mockRestore();
  });

  it("interpreta la respuesta de Hacienda", async () => {
    const espia = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ nombre: "JUAN PEREZ MORA", tipoIdentificacion: "01" })),
      );
    expect(await proveedorHacienda.consultar("1-0000-0000")).toEqual({
      nombre: "Juan Perez Mora",
      tipo: "fisica",
      fuente: "hacienda",
    });
    espia.mockRestore();
  });

  it("devuelve null si Hacienda no conoce el número", async () => {
    const espia = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("", { status: 404 }));
    expect(await proveedorHacienda.consultar("100000000")).toBeNull();
    espia.mockRestore();
  });
});
