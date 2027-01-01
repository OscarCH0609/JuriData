import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { googleDisponible } from "./proveedores";

function responder(cuerpo: unknown, status = 200) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(cuerpo), { status })),
  );
}

describe("googleDisponible", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "relleno");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("lo esconde solo cuando el proyecto lo tiene apagado", async () => {
    responder({ external: { google: false } });
    expect(await googleDisponible()).toBe(false);
    responder({ external: { google: true } });
    expect(await googleDisponible()).toBe(true);
  });

  it("lo muestra si no se puede consultar", async () => {
    responder({}, 500);
    expect(await googleDisponible()).toBe(true);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("sin red")));
    expect(await googleDisponible()).toBe(true);
  });
});
