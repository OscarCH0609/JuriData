import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { obtenerSesion } from "@/features/cuentas/contexto";
import { escriturasDeQuincena, leerQuincena } from "@/features/protocolo/datosIndice";
import { escribirCsv } from "@/lib/csv";
import { hoyCostaRica } from "@/lib/plazos";
import { quincenaAnterior, quincenaDe } from "@/lib/protocolo";

/**
 * Exporta el índice de una quincena a CSV como borrador de trabajo. La
 * presentación oficial se hace en la plataforma INDEX del Archivo Nacional,
 * con el formato que esa plataforma exija.
 */
export async function GET(request: NextRequest) {
  const sesion = await obtenerSesion();
  const m = sesion?.membresia;
  if (!sesion || !m || !sesion.perfil?.es_notario)
    return NextResponse.json({ error: "no autorizado" }, { status: 401 });
  if (!m.es_admin && !m.permisos.includes("protocolo"))
    return NextResponse.json({ error: "permiso" }, { status: 403 });

  const url = new URL(request.url);
  const q = leerQuincena(
    {
      anio: url.searchParams.get("anio") ?? undefined,
      mes: url.searchParams.get("mes") ?? undefined,
      q: url.searchParams.get("q") ?? undefined,
    },
    quincenaAnterior(quincenaDe(hoyCostaRica())),
  );
  const { escrituras } = await escriturasDeQuincena(q);
  const t = await getTranslations("protocolo.indice");
  const filas = [
    [
      t("columnas.numero"),
      t("columnas.fecha"),
      t("columnas.hora"),
      t("columnas.tomo"),
      t("columnas.folioInicio"),
      t("columnas.folioFin"),
      t("columnas.acto"),
      t("columnas.otorgantes"),
      t("columnas.moneda"),
      t("columnas.cuantia"),
      t("columnas.estado"),
    ],
    ...escrituras.map((e) => [
      e.numero,
      e.fecha,
      e.hora?.slice(0, 5) ?? "",
      e.tomo?.numero ?? "",
      e.folio_inicio,
      e.folio_fin,
      e.acto,
      e.otorgantes,
      e.moneda,
      e.cuantia ?? "",
      t(`estados.${e.estado}`),
    ]),
  ];
  const nombre = `indice-${q.anio}-${String(q.mes).padStart(2, "0")}-q${q.quincena}.csv`;
  return new NextResponse(escribirCsv(filas), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nombre}"`,
      "Cache-Control": "no-store",
    },
  });
}
