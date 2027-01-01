import { aCentimos, deCentimos, type Moneda } from "@/lib/dinero";

export interface CargoReporte {
  fecha: string;
  tipo: "honorario" | "gasto";
  moneda: Moneda;
  monto: number | string;
  iva: number | string;
}
export interface PagoReporte {
  fecha: string;
  moneda: Moneda;
  monto: number | string;
}
export interface GastoReporte {
  fecha: string;
  moneda: Moneda;
  monto: number | string;
  iva: number | string;
}

export interface FilaMensual {
  mes: number; // 1-12
  honorarios: number; // base gravada facturada
  ivaCobrado: number; // IVA trasladado (débito fiscal)
  reembolsables: number; // gastos cobrados al cliente sin IVA del despacho
  cobrado: number; // pagos recibidos
  gastos: number; // gastos del despacho (base)
  ivaSoportado: number; // IVA pagado en compras (crédito fiscal)
  ivaNeto: number; // ivaCobrado − ivaSoportado
}

const mesDe = (fecha: string) => Number(fecha.slice(5, 7));

/**
 * Resumen mensual de un año y una moneda. Es una base de apoyo para el
 * formulario D-150 de IVA: no reemplaza la revisión de un contador.
 */
export function resumenMensual(
  anio: number,
  moneda: Moneda,
  cargos: CargoReporte[],
  pagos: PagoReporte[],
  gastos: GastoReporte[],
): FilaMensual[] {
  const meses = Array.from({ length: 12 }, () => ({
    honorarios: 0,
    ivaCobrado: 0,
    reembolsables: 0,
    cobrado: 0,
    gastos: 0,
    ivaSoportado: 0,
  }));
  const delAnio = (f: { fecha: string; moneda: Moneda }) =>
    f.fecha.startsWith(`${anio}-`) && f.moneda === moneda;

  for (const c of cargos.filter(delAnio)) {
    const m = meses[mesDe(c.fecha) - 1]!;
    if (c.tipo === "honorario") {
      m.honorarios += aCentimos(c.monto);
      m.ivaCobrado += aCentimos(c.iva);
    } else {
      m.reembolsables += aCentimos(c.monto);
    }
  }
  for (const p of pagos.filter(delAnio)) meses[mesDe(p.fecha) - 1]!.cobrado += aCentimos(p.monto);
  for (const g of gastos.filter(delAnio)) {
    const m = meses[mesDe(g.fecha) - 1]!;
    m.gastos += aCentimos(g.monto);
    m.ivaSoportado += aCentimos(g.iva);
  }

  return meses.map((m, i) => ({
    mes: i + 1,
    honorarios: deCentimos(m.honorarios),
    ivaCobrado: deCentimos(m.ivaCobrado),
    reembolsables: deCentimos(m.reembolsables),
    cobrado: deCentimos(m.cobrado),
    gastos: deCentimos(m.gastos),
    ivaSoportado: deCentimos(m.ivaSoportado),
    ivaNeto: deCentimos(m.ivaCobrado - m.ivaSoportado),
  }));
}

export function totalAnual(filas: FilaMensual[]): Omit<FilaMensual, "mes"> {
  const suma = (k: keyof Omit<FilaMensual, "mes">) =>
    deCentimos(filas.reduce((a, f) => a + aCentimos(f[k]), 0));
  return {
    honorarios: suma("honorarios"),
    ivaCobrado: suma("ivaCobrado"),
    reembolsables: suma("reembolsables"),
    cobrado: suma("cobrado"),
    gastos: suma("gastos"),
    ivaSoportado: suma("ivaSoportado"),
    ivaNeto: suma("ivaNeto"),
  };
}
