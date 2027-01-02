"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { EstadoFormulario } from "@/features/configuracion/acciones";
import { obtenerContexto } from "@/features/cuentas/contexto";
import { MONEDAS } from "@/lib/dinero";
import { calcularPorTramos, leerTramos, type DetalleTramo, type Tramo } from "@/lib/tarifas";

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
// `optional()`: un campo que el formulario no incluye llega como undefined.
const uuidOpcional = z
  .union([z.literal(""), z.uuid()])
  .optional()
  .transform((v) => v || null);
const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);
const monto = z.coerce.number().positive().max(999_999_999_999);

/** Requiere el módulo de cobros (o reportes) sin redirigir: devuelve el error. */
async function contextoCon(modulo: "cobros" | "reportes") {
  const ctx = await obtenerContexto();
  const permitido = ctx.esAdmin || ctx.membresia.permisos.includes(modulo);
  return { ...ctx, permitido };
}

export async function registrarCargo(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = z
    .object({
      cliente_id: z.uuid(),
      expediente_id: uuidOpcional,
      tipo: z.enum(["honorario", "gasto"]),
      fecha,
      descripcion: z.string().trim().min(1).max(300),
      moneda: z.enum(MONEDAS),
      monto,
      aplica_iva: z.boolean(),
    })
    .safeParse({
      ...Object.fromEntries(formData),
      aplica_iva: formData.get("aplica_iva") === "on",
    });
  if (!datos.success) return { error: "validacion" };
  const { supabase, despachoId, despacho, usuario, permitido } = await contextoCon("cobros");
  if (!permitido) return { error: "permiso" };

  const { aplica_iva, ...fila } = datos.data;
  const tasa = fila.tipo === "honorario" && aplica_iva ? Number(despacho.tasa_iva) : 0;
  const { error } = await supabase
    .from("cargos")
    .insert({ ...fila, tasa_iva: tasa, despacho_id: despachoId, creado_por: usuario.id });
  if (error) return { error: "servidor" };
  revalidatePath("/cobros");
  redirect(`/cobros/clientes/${fila.cliente_id}`);
}

export async function registrarPago(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = z
    .object({
      cliente_id: z.uuid(),
      expediente_id: uuidOpcional,
      fecha,
      moneda: z.enum(MONEDAS),
      monto,
      metodo: z.enum(["sinpe", "transferencia", "efectivo", "tarjeta", "otro"]),
      referencia: textoOpcional(100),
      notas: textoOpcional(1000),
    })
    .safeParse(Object.fromEntries(formData));
  if (!datos.success) return { error: "validacion" };
  const { supabase, despachoId, usuario, permitido } = await contextoCon("cobros");
  if (!permitido) return { error: "permiso" };

  const { error } = await supabase
    .from("pagos")
    .insert({ ...datos.data, despacho_id: despachoId, creado_por: usuario.id });
  if (error) return { error: "servidor" };
  revalidatePath("/cobros");
  redirect(`/cobros/clientes/${datos.data.cliente_id}`);
}

/** Anular un movimiento: solo el administrador, para corregir errores de digitación. */
export async function eliminarMovimiento(formData: FormData) {
  const { id, tabla } = z
    .object({ id: z.uuid(), tabla: z.enum(["cargos", "pagos"]) })
    .parse(Object.fromEntries(formData));
  const { supabase, esAdmin } = await obtenerContexto();
  if (!esAdmin) return;
  await supabase.from(tabla).delete().eq("id", id);
  revalidatePath("/cobros", "layout");
}

export async function guardarAcuerdo(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = z
    .object({
      expediente_id: z.uuid(),
      tipo: z.enum(["fijo", "por_etapa", "cuota_litis"]),
      // El formulario solo envía el valor que corresponde al tipo de acuerdo.
      moneda: z.enum(MONEDAS).default("CRC"),
      monto: z
        .union([z.literal(""), z.coerce.number().positive()])
        .optional()
        .transform((v) => (v === "" || v === undefined ? null : v)),
      porcentaje: z
        .union([z.literal(""), z.coerce.number().positive().max(100)])
        .optional()
        .transform((v) => (v === "" || v === undefined ? null : v)),
      notas: textoOpcional(2000),
    })
    .refine((d) => (d.tipo === "cuota_litis" ? d.porcentaje !== null : d.monto !== null))
    .safeParse(Object.fromEntries(formData));
  if (!datos.success) return { error: "validacion" };
  const { supabase, despachoId, permitido } = await contextoCon("cobros");
  if (!permitido) return { error: "permiso" };
  const { error } = await supabase
    .from("acuerdos_honorarios")
    .upsert({ ...datos.data, despacho_id: despachoId, actualizado_en: new Date().toISOString() });
  if (error) return { error: "servidor" };
  revalidatePath(`/expedientes/${datos.data.expediente_id}`);
  return { ok: true };
}

export async function registrarGasto(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = z
    .object({
      fecha,
      proveedor: z.string().trim().min(1).max(200),
      descripcion: textoOpcional(300),
      categoria: z.string().trim().min(1).max(60),
      moneda: z.enum(MONEDAS),
      monto: z.coerce.number().min(0).max(999_999_999_999),
      iva: z.coerce.number().min(0).max(999_999_999_999),
      numero_comprobante: textoOpcional(60),
    })
    .safeParse(Object.fromEntries(formData));
  if (!datos.success) return { error: "validacion" };
  const { supabase, despachoId, permitido } = await contextoCon("reportes");
  if (!permitido) return { error: "permiso" };
  const { error } = await supabase
    .from("gastos_despacho")
    .insert({ ...datos.data, despacho_id: despachoId });
  if (error) return { error: "servidor" };
  revalidatePath("/reportes", "layout");
  return { ok: true };
}

export async function eliminarGasto(formData: FormData) {
  const id = z.uuid().parse(formData.get("id"));
  const { supabase } = await obtenerContexto();
  await supabase.from("gastos_despacho").delete().eq("id", id);
  revalidatePath("/reportes", "layout");
}

export async function guardarTabla(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = z
    .object({
      id: uuidOpcional,
      nombre: z.string().trim().min(1).max(120),
      tipo: z.enum(["honorarios", "timbres"]),
      minimo: z.coerce.number().min(0),
      notas: textoOpcional(1000),
      tramos: z.string().max(5000),
    })
    .safeParse(Object.fromEntries(formData));
  if (!datos.success) return { error: "validacion" };
  const tramos = leerTramos(datos.data.tramos);
  if (!tramos || tramos.length === 0) return { error: "validacion" };
  const { supabase, despachoId, esAdmin } = await obtenerContexto();
  if (!esAdmin) return { error: "permiso" };
  const { id, ...resto } = datos.data;
  const fila = { ...resto, tramos, despacho_id: despachoId };
  const { error } = id
    ? await supabase.from("tablas_tarifas").update(fila).eq("id", id)
    : await supabase.from("tablas_tarifas").insert(fila);
  if (error) return { error: "servidor" };
  revalidatePath("/configuracion/tarifas");
  return { ok: true };
}

export async function eliminarTabla(formData: FormData) {
  const id = z.uuid().parse(formData.get("id"));
  const { supabase } = await obtenerContexto();
  await supabase.from("tablas_tarifas").delete().eq("id", id);
  revalidatePath("/configuracion/tarifas");
}

export interface ResultadoCalculo {
  resultados?: {
    nombre: string;
    tipo: string;
    total: number;
    detalle: DetalleTramo[];
    seAplicoMinimo: boolean;
  }[];
  monto?: number;
  error?: boolean;
}

/** Calculadora: aplica todas las tablas activas elegidas a un monto. No guarda nada. */
export async function calcularTarifas(
  _previo: ResultadoCalculo,
  formData: FormData,
): Promise<ResultadoCalculo> {
  const datos = z
    .object({
      monto: z.coerce.number().min(0).max(999_999_999_999),
      tablas: z.array(z.uuid()).min(1),
    })
    .safeParse({ monto: formData.get("monto"), tablas: formData.getAll("tablas") });
  if (!datos.success) return { error: true };
  const { supabase, despachoId } = await obtenerContexto();
  const { data } = await supabase
    .from("tablas_tarifas")
    .select("nombre, tipo, tramos, minimo")
    .eq("despacho_id", despachoId)
    .in("id", datos.data.tablas)
    .returns<{ nombre: string; tipo: string; tramos: Tramo[]; minimo: number }[]>();
  return {
    monto: datos.data.monto,
    resultados: (data ?? []).map((t) => ({
      nombre: t.nombre,
      tipo: t.tipo,
      ...calcularPorTramos(datos.data.monto, t.tramos, Number(t.minimo)),
    })),
  };
}
