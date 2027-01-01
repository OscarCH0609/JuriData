import { randomBytes } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

beforeAll(() => {
  process.env.TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("base64");
});

describe("cifrado AES-GCM", async () => {
  const { cifrar, descifrar } = await import("./cifrado");

  it("descifra lo que cifra", () => {
    const valor = cifrar("1//token-de-prueba");
    expect(valor.startsWith("v1.")).toBe(true);
    expect(valor).not.toContain("token-de-prueba");
    expect(descifrar(valor)).toBe("1//token-de-prueba");
  });

  it("usa un IV distinto cada vez", () => {
    expect(cifrar("a")).not.toBe(cifrar("a"));
  });

  it("detecta un valor alterado", () => {
    const partes = cifrar("secreto").split(".");
    partes[3] = Buffer.from("otra cosa").toString("base64url");
    expect(() => descifrar(partes.join("."))).toThrow();
  });
});
