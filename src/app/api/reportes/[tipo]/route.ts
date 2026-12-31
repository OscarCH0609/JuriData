import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { obtenerSesion } from "@/features/cuentas/contexto";
import { resumenMensual, totalAnual } from "@/features/reportes/calculos";
import { anioValido, datosDelAnio } from "@/features/reportes/datos";
import { escribirCsv } from "@/lib/csv";
import { hoyCostaRica } from "@/lib/plazos";

const COLUMNAS = [
  "honorarios",
  "ivaCobrado",
  "reembolsables",
  "cobrado",
  "gastos",
  "ivaSoportado",
  "ivaNeto",
] as const;

/** Exporta los reportes de apoyo en CSV (se abre directo en Excel). */
export async function GET(request: NextRequest, { params }: { params: Promise<{ tipo: string }> }) {
  const { tipo } = await params;
  const sesion = await obtenerSesion();
  const m = sesion?.membresia;
  if (!sesion || !m) return NextResponse.json({ error: "no autorizado" }, { status: 401 });
  if (!m.es_admin && !m.permisos.includes("reportes"))
    return NextResponse.json({ error: "permiso" }, { status: 403 });

  const url = new URL(request.url);
  const anio = anioValido(
    url.searchParams.get("anio") ?? undefined,
    Number(hoyCostaRica().slice(0, 4)),
  );
  const moneda = url.searchParams.get("moneda") === "USD" ? "USD" : "CRC";
  const t = await getTranslations("reportes");
  const datos = await datosDelAnio(sesion.supabase, m.despacho_id, anio);
  const encabezado = [t("mes"), ...COLUMNAS.map((k) => t(`columnas.${k}`))];
  const advertencia = [t("advertencia")];

  let filas: (string | number)[][];
  let nombre: string;
  if (tipo === "iva-mensual") {
    const resumen = resumenMensual(anio, moneda, datos.cargos, datos.pagos, datos.gastos);
    const total = totalAnual(resumen);
    filas = [
      advertencia,
      [t("ivaMensual", { moneda }), String(anio)],
      encabezado,
      ...resumen.map((f) => [
        `${anio}-${String(f.mes).padStart(2, "0")}`,
        ...COLUMNAS.map((k) => f[k]),
      ]),
      [t("total"), ...COLUMNAS.map((k) => total[k])],
    ];
    nombre = `iva-mensual-${anio}-${moneda}.csv`;
  } else if (tipo === "anual") {
    filas = [
      advertencia,
      [t("renta"), String(anio)],
      [t("moneda"), ...COLUMNAS.map((k) => t(`columnas.${k}`))],
    ];
    for (const mon of ["CRC", "USD"] as const) {
      const total = totalAnual(resumenMensual(anio, mon, datos.cargos, datos.pagos, datos.gastos));
      if (COLUMNAS.some((k) => total[k] !== 0) || mon === "CRC")
        filas.push([mon, ...COLUMNAS.map((k) => total[k])]);
    }
    nombre = `resumen-anual-${anio}.csv`;
  } else if (tipo === "gastos") {
    const { data } = await sesion.supabase
      .from("gastos_despacho")
      .select("fecha, proveedor, descripcion, categoria, numero_comprobante, moneda, monto, iva")
      .eq("despacho_id", m.despacho_id)
      .gte("fecha", `${anio}-01-01`)
      .lte("fecha", `${anio}-12-31`)
      .order("fecha")
      .returns<Record<string, string | number | null>[]>();
    const g = await getTranslations("reportes.gastos");
    filas = [
      advertencia,
      [
        g("fecha"),
        g("proveedor"),
        g("descripcion"),
        g("categoria"),
        g("comprobante"),
        g("moneda"),
        g("monto"),
        g("iva"),
      ].map(String),
      ...(data ?? []).map((r) =>
        [
          "fecha",
          "proveedor",
          "descripcion",
          "categoria",
          "numero_comprobante",
          "moneda",
          "monto",
          "iva",
        ].map((k) => r[k] ?? ""),
      ),
    ];
    nombre = `gastos-${anio}.csv`;
  } else {
    return NextResponse.json({ error: "tipo desconocido" }, { status: 404 });
  }

  return new NextResponse(escribirCsv(filas), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nombre}"`,
      "Cache-Control": "no-store",
    },
  });
}
