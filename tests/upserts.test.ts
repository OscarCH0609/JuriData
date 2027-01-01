import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// ON CONFLICT (columnas) necesita una restricción o índice único COMPLETO sobre
// esas columnas. Con uno parcial (… where …) Postgres responde 42P10 y el
// guardado falla solo contra la base real.
const raiz = process.cwd();
const fuentes = readdirSync(join(raiz, "src"), { recursive: true, encoding: "utf8" })
  .filter((f) => f.endsWith(".ts") || f.endsWith(".tsx"))
  .map((f) => readFileSync(join(raiz, "src", f), "utf8"));
const carpeta = join(raiz, "supabase/migrations");
const sql = readdirSync(carpeta)
  .sort()
  .map((f) => readFileSync(join(carpeta, f), "utf8"))
  .join("\n");

const normalizar = (columnas: string) => columnas.replace(/\s/g, "");
const completas = new Set([
  ...[...sql.matchAll(/^\s*(?:alter table .*?)?unique \(([^)]+)\)/gm)].map((m) =>
    normalizar(m[1]!),
  ),
  ...[...sql.matchAll(/create unique index[^;(]*\(([^)]+)\)\s*;/g)].map((m) => normalizar(m[1]!)),
]);
const destinos = fuentes.flatMap((codigo) =>
  [...codigo.matchAll(/onConflict:\s*"([^"]+)"/g)].map((m) => normalizar(m[1]!)),
);

describe("upserts", () => {
  it("encuentra los upserts del código", () => expect(destinos.length).toBeGreaterThan(0));
  it.each(destinos)("%s tiene una restricción única completa", (columnas) => {
    expect(completas).toContain(columnas);
  });
});
