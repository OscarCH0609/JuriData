import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { claseBotonPrimario, claseBotonSecundario, claseControl } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { Vacio } from "@/components/ui/Vacio";
import { requerirModulo } from "@/features/cuentas/contexto";
import { EtiquetaPlazo } from "@/features/expedientes/EtiquetaPlazo";
import { ESTADOS_EXPEDIENTE, type EstadoExpediente } from "@/features/expedientes/tipos";
import { metadatosDeModulo } from "@/features/modulos/PaginaModulo";
import { hoyCostaRica } from "@/lib/plazos";

export const generateMetadata: () => Promise<Metadata> = metadatosDeModulo("expedientes");

interface Fila {
  id: string;
  numero: string;
  numero_judicial: string | null;
  titulo: string;
  estado: EstadoExpediente;
  cliente: { nombre: string } | null;
  etapas: {
    nombre: string;
    orden: number;
    vencimiento: string | null;
    completada: string | null;
    inicio: string | null;
  }[];
}

export default async function PaginaExpedientes({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string }>;
}) {
  const { q = "", estado: estadoCrudo } = await searchParams;
  const estado = ESTADOS_EXPEDIENTE.includes(estadoCrudo as EstadoExpediente)
    ? (estadoCrudo as EstadoExpediente)
    : "activo";
  const t = await getTranslations("expedientes");
  const tModulo = await getTranslations("modulos.expedientes");
  const { supabase, despachoId } = await requerirModulo("expedientes");
  const hoy = hoyCostaRica();

  let consulta = supabase
    .from("expedientes")
    .select(
      "id, numero, numero_judicial, titulo, estado, cliente:personas!expedientes_cliente_id_fkey(nombre), etapas:etapas_expediente(nombre, orden, vencimiento, completada, inicio)",
    )
    .eq("despacho_id", despachoId)
    .eq("estado", estado)
    .order("creado_en", { ascending: false })
    .limit(200);
  const busqueda = q.trim().replace(/[%,()]/g, " ");
  if (busqueda) {
    consulta = consulta.or(
      `titulo.ilike.%${busqueda}%,numero.ilike.%${busqueda}%,numero_judicial.ilike.%${busqueda}%`,
    );
  }
  const { data } = await consulta.returns<Fila[]>();

  return (
    <div className="max-w-5xl">
      <EncabezadoPagina
        titulo={tModulo("titulo")}
        descripcion={tModulo("descripcion")}
        acciones={
          <Link href="/expedientes/nuevo" className={claseBotonPrimario}>
            {t("nuevo.encabezado")}
          </Link>
        }
      />

      <form className="mt-6 flex flex-wrap items-end gap-3" role="search">
        <div className="min-w-64 flex-1">
          <label htmlFor="q" className="sr-only">
            {t("buscar")}
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder={t("buscarPlaceholder")}
            className={claseControl}
          />
        </div>
        <label htmlFor="estado" className="sr-only">
          {t("estado")}
        </label>
        <select
          id="estado"
          name="estado"
          defaultValue={estado}
          className={`${claseControl} w-auto`}
        >
          {ESTADOS_EXPEDIENTE.map((e) => (
            <option key={e} value={e}>
              {t(`estados.${e}`)}
            </option>
          ))}
        </select>
        <button type="submit" className={claseBotonSecundario}>
          {t("buscar")}
        </button>
      </form>

      {(data ?? []).length === 0 ? (
        <Vacio texto={busqueda ? t("sinResultados") : t("vacio")} />
      ) : (
        <ul className="divide-regla border-regla mt-6 divide-y border-t">
          {(data ?? []).map((x) => {
            const actual = [...x.etapas]
              .sort((a, b) => a.orden - b.orden)
              .find((e) => !e.completada);
            return (
              <li key={x.id} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[9rem_1fr_auto]">
                <p className="text-sepia font-serif tabular-nums">{x.numero}</p>
                <div>
                  <Link
                    href={`/expedientes/${x.id}`}
                    className="text-acento font-serif text-lg font-medium hover:underline"
                  >
                    {x.titulo}
                  </Link>
                  <p className="text-sepia text-sm">
                    {x.cliente?.nombre}
                    {actual ? (
                      <span className="ml-3">{t("etapaActual", { etapa: actual.nombre })}</span>
                    ) : null}
                  </p>
                </div>
                <p className="text-sm sm:text-right">
                  {actual?.vencimiento ? (
                    <EtiquetaPlazo vencimiento={actual.vencimiento} hoy={hoy} />
                  ) : null}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
