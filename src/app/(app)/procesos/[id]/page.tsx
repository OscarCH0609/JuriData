import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { claseBotonSecundario } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { requerirModulo } from "@/features/cuentas/contexto";
import { archivarPlantilla, duplicarPlantilla } from "@/features/procesos/acciones";
import { obtenerPlantilla } from "@/features/procesos/consultas";
import type { Plantilla } from "@/features/procesos/esquema";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const p = await obtenerPlantilla((await params).id);
  return { title: p.nombre };
}

export default async function PaginaPlantilla({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requerirModulo("procesos");
  const p = await obtenerPlantilla(id);
  const t = await getTranslations("procesos");
  const formato = await getFormatter();

  const { data: versiones } = await supabase
    .from("plantillas_proceso")
    .select("id, version, creado_en, vigente")
    .eq("familia_id", p.familia_id)
    .order("version", { ascending: false })
    .returns<(Pick<Plantilla, "id" | "version" | "creado_en"> & { vigente: boolean })[]>();

  const vigente = (versiones ?? []).find((v) => v.vigente)?.id === p.id;

  return (
    <div className="max-w-3xl">
      <EncabezadoPagina
        titulo={p.nombre}
        descripcion={p.descripcion ?? undefined}
        acciones={
          vigente ? (
            <>
              <Link href={`/procesos/${p.id}/editar`} className={claseBotonSecundario}>
                {t("editar")}
              </Link>
              <form action={duplicarPlantilla}>
                <input type="hidden" name="id" value={p.id} />
                <button type="submit" className={claseBotonSecundario}>
                  {t("duplicar")}
                </button>
              </form>
            </>
          ) : null
        }
      />

      <p className="text-sepia mt-4 text-sm tabular-nums">
        {t("versionActual", { version: p.version })}
        {p.honorarios_sugeridos
          ? ` · ${t("honorarios", {
              monto: formato.number(Number(p.honorarios_sugeridos), {
                style: "currency",
                currency: "CRC",
                maximumFractionDigits: 0,
              }),
            })}`
          : ""}
        {vigente ? "" : ` · ${t("versionAnterior")}`}
      </p>

      {/* Legajo foliado: cada etapa es un folio en la columna de margen */}
      <ol className="mt-8">
        {p.etapas.map((e, i) => (
          <li key={i} className="border-regla grid grid-cols-[4rem_1fr] gap-6 border-t py-5">
            <p className="text-sepia font-serif text-xl tabular-nums">
              {t("folio", { numero: i + 1 })}
            </p>
            <div>
              <h2 className="font-serif text-xl font-medium">{e.nombre}</h2>
              <p className="text-sepia text-sm">
                {e.plazo_dias
                  ? t(e.dias_habiles ? "plazoHabiles" : "plazoNaturales", { dias: e.plazo_dias })
                  : t("sinPlazo")}
              </p>
              {e.descripcion ? <p className="mt-2">{e.descripcion}</p> : null}
              {e.tareas.length > 0 ? (
                <ul className="mt-3 list-disc space-y-1 pl-5">
                  {e.tareas.map((tarea, j) => (
                    <li key={j}>{tarea}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </li>
        ))}
      </ol>

      {p.campos.length > 0 ? (
        <section className="border-regla mt-6 border-t pt-6">
          <h2 className="font-serif text-2xl font-medium">{t("camposTitulo")}</h2>
          <ul className="mt-3 space-y-1">
            {p.campos.map((c) => (
              <li key={c.clave}>
                {c.etiqueta}
                <span className="text-sepia ml-3">{t(`tiposCampo.${c.tipo}`)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {(versiones ?? []).length > 1 ? (
        <section className="border-regla mt-8 border-t pt-6">
          <h2 className="font-serif text-2xl font-medium">{t("historial")}</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {(versiones ?? []).map((v) => (
              <li key={v.id} className="tabular-nums">
                <Link href={`/procesos/${v.id}`} className="text-acento hover:underline">
                  {t("versionN", { version: v.version })}
                </Link>
                <span className="text-sepia ml-3">
                  {formato.dateTime(new Date(v.creado_en), { dateStyle: "medium" })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {vigente ? (
        <form action={archivarPlantilla} className="border-regla mt-10 border-t pt-6">
          <input type="hidden" name="id" value={p.id} />
          <input type="hidden" name="archivar" value={p.archivada ? "0" : "1"} />
          <button type="submit" className={claseBotonSecundario}>
            {p.archivada ? t("restaurar") : t("archivar")}
          </button>
          <p className="text-sepia mt-1 text-sm">{t("archivarAyuda")}</p>
        </form>
      ) : null}
    </div>
  );
}
