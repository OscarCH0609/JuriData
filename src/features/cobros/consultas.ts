import "server-only";
import { obtenerContexto } from "@/features/cuentas/contexto";
import { aCentimos, deCentimos, type Moneda } from "@/lib/dinero";

export async function obtenerClientesOpcion() {
  const { supabase, despachoId } = await obtenerContexto();
  const { data } = await supabase
    .from("personas")
    .select("id, nombre")
    .eq("despacho_id", despachoId)
    .eq("relacion", "cliente")
    .order("nombre")
    .limit(2000)
    .returns<{ id: string; nombre: string }[]>();
  return data ?? [];
}

export interface Movimiento {
  id: string;
  tabla: "cargos" | "pagos";
  fecha: string;
  descripcion: string;
  moneda: Moneda;
  cargo: number;
  abono: number;
  iva: number;
  expediente: string | null;
  saldo: number;
}

interface FilaCargo {
  id: string;
  fecha: string;
  descripcion: string;
  tipo: "honorario" | "gasto";
  moneda: Moneda;
  monto: number;
  iva: number;
  total: number;
  expediente: { numero: string } | null;
}
interface FilaPago {
  id: string;
  fecha: string;
  moneda: Moneda;
  monto: number;
  metodo: string;
  referencia: string | null;
  expediente: { numero: string } | null;
}

/**
 * Movimientos de un cliente en orden cronológico, con saldo acumulado por
 * moneda (colones y dólares nunca se suman entre sí).
 */
export async function obtenerEstadoCuenta(clienteId: string, expedienteId?: string | null) {
  const { supabase } = await obtenerContexto();
  let cargos = supabase
    .from("cargos")
    .select(
      "id, fecha, descripcion, tipo, moneda, monto, iva, total, expediente:expedientes(numero)",
    )
    .eq("cliente_id", clienteId);
  let pagos = supabase
    .from("pagos")
    .select("id, fecha, moneda, monto, metodo, referencia, expediente:expedientes(numero)")
    .eq("cliente_id", clienteId);
  if (expedienteId) {
    cargos = cargos.eq("expediente_id", expedienteId);
    pagos = pagos.eq("expediente_id", expedienteId);
  }
  const [{ data: c }, { data: p }] = await Promise.all([
    cargos.returns<FilaCargo[]>(),
    pagos.returns<FilaPago[]>(),
  ]);

  const filas = [
    ...(c ?? []).map((x) => ({
      id: x.id,
      tabla: "cargos" as const,
      fecha: x.fecha,
      descripcion: x.descripcion,
      tipo: x.tipo,
      moneda: x.moneda,
      cargo: Number(x.total),
      abono: 0,
      iva: Number(x.iva),
      expediente: x.expediente?.numero ?? null,
    })),
    ...(p ?? []).map((x) => ({
      id: x.id,
      tabla: "pagos" as const,
      fecha: x.fecha,
      descripcion: x.referencia ?? "",
      tipo: x.metodo,
      moneda: x.moneda,
      cargo: 0,
      abono: Number(x.monto),
      iva: 0,
      expediente: x.expediente?.numero ?? null,
    })),
  ].sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.tabla === "cargos" ? -1 : 1));

  const acumulado: Record<Moneda, number> = { CRC: 0, USD: 0 };
  const movimientos = filas.map((f) => {
    acumulado[f.moneda] += aCentimos(f.cargo) - aCentimos(f.abono);
    return { ...f, saldo: deCentimos(acumulado[f.moneda]) };
  });
  const monedas = (["CRC", "USD"] as const).filter((m) => movimientos.some((x) => x.moneda === m));
  return {
    movimientos,
    monedas,
    saldos: { CRC: deCentimos(acumulado.CRC), USD: deCentimos(acumulado.USD) },
  };
}
