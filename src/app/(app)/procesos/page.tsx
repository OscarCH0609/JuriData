import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { claseBotonPrimario } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { Vacio } from "@/components/ui/Vacio";
import { requerirModulo } from "@/features/cuentas/contexto";
import { metadatosDeModulo } from "@/features/modulos/PaginaModulo";
import { obtenerAreas } from "@/features/procesos/consultas";
import type { Plantilla } from "@/features/procesos/esquema";

export const generateMetadata: () => Promise<Metadata> = metadatosDeModulo("procesos");

export default async function PaginaProcesos({
  searchParams,
}: {
  searchParams: Promise<{ archivadas?: string }>;
}) {
  const { archivadas } = await searchParams;
  const verArchivadas = archivadas === "1";
  const t = await getTranslations("procesos");
  const tModulo = await getTranslations("modulos.procesos");
  const formato = await getFormatter();
  const { supabase, despachoId } = await requerirModulo("procesos");

  const [{ data }, areas] = await Promise.all([
    supabase
      .from("plantillas_proceso")
      .select("id, nombre, area_id, version, etapas, honorarios_sugeridos, archivada")
      .eq("despacho_id", despachoId)
      .eq("vigente", true)
      .eq("archivada", verArchivadas)
      .order("nombre")
      .returns<Plantilla[]>(),
    obtenerAreas(false),
  ]);
  const plantillas = data ?? [];
  const grupos = [
    ...areas.map((a) => ({ id: a.id, nombre: a.nombre })),
    { id: null, nombre: t("sinArea") },
  ]
    .map((g) => ({ ...g, plantillas: plantillas.filter((p) => p.area_id === g.id) }))
    .filter((g) => g.plantillas.length > 0);

  return (
    <div className="max-w-4xl">
      <EncabezadoPagina
        titulo={tModulo("titulo")}
        descripcion={tModulo("descripcion")}
        acciones={
          <Link href="/procesos/nueva" className={claseBotonPrimario}>
            {t("nueva")}
          </Link>
        }
      />
      <p className="mt-4 text-sm">
        <Link
          href={verArchivadas ? "/procesos" : "/procesos?archivadas=1"}
          className="text-acento hover:underline"
        >
          {verArchivadas ? t("verVigentes") : t("verArchivadas")}
        </Link>
      </p>

      {grupos.length === 0 ? (
        <Vacio texto={verArchivadas ? t("vacioArchivadas") : t("vacio")} />
      ) : (
        grupos.map((g) => (
          <section
            key={g.id ?? "sin-area"}
            aria-labelledby={`area-${g.id ?? "ninguna"}`}
            className="mt-10"
          >
            <h2 id={`area-${g.id ?? "ninguna"}`} className="font-serif text-2xl font-medium">
              {g.nombre}
            </h2>
            <ul className="divide-regla border-regla mt-3 divide-y border-t">
              {g.plantillas.map((p) => (
                <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-2 py-4">
                  <Link
                    href={`/procesos/${p.id}`}
                    className="text-acento font-semibold hover:underline"
                  >
                    {p.nombre}
                  </Link>
                  <span className="text-sepia text-sm tabular-nums">
                    {t("resumen", { etapas: p.etapas.length, version: p.version })}
                    {p.honorarios_sugeridos
                      ? ` · ${formato.number(Number(p.honorarios_sugeridos), { style: "currency", currency: "CRC", maximumFractionDigits: 0 })}`
                      : ""}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
