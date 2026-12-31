import { describe, expect, it } from "vitest";
import { resumenMensual, totalAnual } from "./calculos";

describe("reportes de apoyo", () => {
  const cargos = [
    {
      fecha: "2026-03-05",
      tipo: "honorario" as const,
      moneda: "CRC" as const,
      monto: 100000,
      iva: 13000,
    },
    { fecha: "2026-03-20", tipo: "gasto" as const, moneda: "CRC" as const, monto: 5000, iva: 0 },
    {
      fecha: "2026-04-01",
      tipo: "honorario" as const,
      moneda: "USD" as const,
      monto: 500,
      iva: 65,
    },
    { fecha: "2025-12-31", tipo: "honorario" as const, moneda: "CRC" as const, monto: 999, iva: 1 },
  ];
  const pagos = [{ fecha: "2026-03-28", moneda: "CRC" as const, monto: "60000.50" }];
  const gastos = [{ fecha: "2026-03-10", moneda: "CRC" as const, monto: 20000, iva: 2600 }];

  it("agrupa por mes y moneda, sin mezclar años", () => {
    const filas = resumenMensual(2026, "CRC", cargos, pagos, gastos);
    expect(filas).toHaveLength(12);
    expect(filas[2]).toEqual({
      mes: 3,
      honorarios: 100000,
      ivaCobrado: 13000,
      reembolsables: 5000,
      cobrado: 60000.5,
      gastos: 20000,
      ivaSoportado: 2600,
      ivaNeto: 10400,
    });
    expect(filas[3]!.honorarios).toBe(0); // el de abril está en dólares
  });

  it("suma el total del año", () => {
    const total = totalAnual(resumenMensual(2026, "CRC", cargos, pagos, gastos));
    expect(total.ivaNeto).toBe(10400);
    expect(total.cobrado).toBe(60000.5);
  });
});
