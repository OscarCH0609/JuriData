import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { aGoogle, deGoogle } = await import("./sincronizacion");

describe("conversión de eventos con Google Calendar", () => {
  it("un evento de todo el día usa fechas con fin exclusivo", () => {
    const g = aGoogle({
      id: "x",
      titulo: "Vence plazo",
      inicio: "2026-12-30T06:00:00Z",
      fin: "2026-12-30T06:00:00Z",
      todo_el_dia: true,
      lugar: null,
      notas: null,
    });
    expect(g.start).toEqual({ date: "2026-12-30" });
    expect(g.end).toEqual({ date: "2026-12-31" });
    expect(g.extendedProperties?.private?.juridata_id).toBe("x");
  });

  it("vuelve de Google al mismo día", () => {
    const local = deGoogle({
      id: "g",
      summary: "Firma",
      start: { date: "2026-12-30" },
      end: { date: "2026-12-31" },
    });
    expect(local.inicio).toBe("2026-12-30T06:00:00Z");
    expect(local.fin).toBe("2026-12-30T06:00:00Z");
    expect(local.todo_el_dia).toBe(true);
  });

  it("conserva la hora de un evento con hora", () => {
    const local = deGoogle({
      id: "g",
      summary: "Audiencia",
      start: { dateTime: "2026-12-30T09:00:00-06:00" },
      end: { dateTime: "2026-12-30T10:30:00-06:00" },
    });
    expect(local.inicio).toBe("2026-12-30T15:00:00.000Z");
    expect(local.fin).toBe("2026-12-30T16:30:00.000Z");
  });
});
