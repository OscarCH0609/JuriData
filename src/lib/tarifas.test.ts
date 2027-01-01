import { describe, expect, it } from "vitest";
import { calcularIva, sumar } from "./dinero";
import { calcularPorTramos, escribirTramos, leerTramos } from "./tarifas";

describe("dinero", () => {
  it("suma sin errores de coma flotante", () => {
    expect(sumar(0.1, 0.2)).toBe(0.3);
    expect(sumar("1500.55", 499.45, null)).toBe(2000);
  });
  it("redondea el IVA a dos decimales", () => {
    expect(calcularIva(100000, 13)).toBe(13000);
    expect(calcularIva(333.33, 13)).toBe(43.33);
  });
});

describe("tarifas por tramos", () => {
  // Tabla ficticia de ejemplo, no es un arancel real.
  const tramos = leerTramos("0; 1000000; 10\n1000000; 5000000; 5\n5000000; *; 2")!;

  it("lee los tramos escritos uno por línea", () => {
    expect(tramos).toHaveLength(3);
    expect(tramos[2]).toEqual({ desde: 5000000, hasta: null, porcentaje: 2, fijo: 0 });
    expect(escribirTramos(tramos)).toContain("5000000; *; 2; 0");
  });

  it("rechaza líneas inválidas", () => {
    expect(leerTramos("0; 100; abc")).toBeNull();
    expect(leerTramos("500; 100; 5")).toBeNull();
  });

  it("aplica cada porcentaje solo a la parte del monto en su tramo", () => {
    const r = calcularPorTramos(6000000, tramos);
    // 1 000 000 × 10 % + 4 000 000 × 5 % + 1 000 000 × 2 %
    expect(r.total).toBe(100000 + 200000 + 20000);
    expect(r.detalle).toHaveLength(3);
  });

  it("respeta el monto mínimo", () => {
    const r = calcularPorTramos(1000, tramos, 25000);
    expect(r.total).toBe(25000);
    expect(r.seAplicoMinimo).toBe(true);
  });

  it("suma el monto fijo de los tramos alcanzados", () => {
    const r = calcularPorTramos(200, [{ desde: 0, hasta: null, porcentaje: 1, fijo: 50 }]);
    expect(r.total).toBe(52);
  });
});
