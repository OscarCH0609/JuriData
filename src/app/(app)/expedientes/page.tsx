import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { claseBotonPrimario, claseBotonSecundario, claseControl } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { Vacio } from "@/components/ui/Vacio";
import { requerirModulo } from "@/features/cuentas/contexto";
import { EtiquetaPlazo } from "@/features/expedientes/EtiquetaPlazo";
import { ESTADOS_EXPEDIENTE, type EstadoExpediente } from "@/features/expedientes/tipos";
import { metadatosDeModulo } from "@/features/modulos/PaginaModulo";
import { hoyCostaRica } from "@/lib/plazos";
import { normalizarNombre, normalizarNumero, paraFiltro } from "@/lib/texto";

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
  searchParams: Promise<{ q?: string; estado?: string; numero?: string }>;
}) {
  const { numero, q = numero ?? "", estado: estadoCrudo } = await searchParams;
  const estado = ESTADOS_EXPEDIENTE.includes(estadoCrudo as EstadoExpediente)
    ? (estadoCrudo as EstadoExpediente)
    : null;
  const t = await getTranslations("expedientes");
  const tModulo = await getTranslations("modulos.expedientes");
  const { supabase, despachoId } = await requerirModulo("expedientes");
  const hoy = hoyCostaRica();

  // Desde el buscador del menú: con el número exacto se abre el expediente.
  if (numero?.trim()) {
    const { data: exacto } = await supabase
      .from("expedientes")
      .select("id")
      .eq("despacho_id", despachoId)
      .or(
        ["numero_normalizado", "numero_judicial"]
          .map((columna) => `${columna}.eq."${paraFiltro(normalizarNumero(numero))}"`)
          .join(","),
      )
      .limit(2)
      .returns<{ id: string }[]>();
    if (exacto?.length === 1) redirect(`/expedientes/${exacto[0]!.id}`);
  }

  let consulta = supabase
    .from("expedientes")
    .select(
      "id, numero, numero_judicial, titulo, estado, cliente:personas!expedientes_cliente_id_fkey(nombre), etapas:etapas_expediente(nombre, orden, vencimiento, completada, inicio)",
    )
    .eq("despacho_id", despachoId)
    .order("creado_en", { ascending: false })
    .limit(200);
  if (estado) consulta = consulta.eq("estado", estado);
  const busqueda = paraFiltro(q);
  if (busqueda) {
    // El nombre del cliente está en otra tabla: primero se buscan las personas.
    const { data: personas } = await supabase
      .from("personas")
      .select("id")
      .eq("despacho_id", despachoId)
      .ilike("nombre_normalizado", `%${normalizarNombre(busqueda)}%`)
      .limit(100)
      .returns<{ id: string }[]>();
    const filtros = [
      `titulo.ilike.%${busqueda}%`,
      `numero_normalizado.ilike.%${normalizarNumero(busqueda)}%`,
      `numero_judicial.ilike.%${busqueda}%`,
    ];
    const ids = (personas ?? []).map((p) => p.id).join(",");
    if (ids) filtros.push(`cliente_id.in.(${ids})`, `contraparte_id.in.(${ids})`);
    consulta = consulta.or(filtros.join(","));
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
          defaultValue={estado ?? ""}
          className={`${claseControl} sm:w-auto!`}
        >
          <option value="">{t("todosLosEstados")}</option>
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
        <Vacio texto={busqueda ? t("sinResultados") : t(estado ? "vacio" : "vacioTodos")} />
      ) : (
        <ul className="lista mt-6">
          {(data ?? []).map((x) => {
            const actual = [...x.etapas]
              .sort((a, b) => a.orden - b.orden)
              .find((e) => !e.completada);
            return (
              <li key={x.id} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[9rem_1fr_auto]">
                <p className="text-tenue font-semibold tabular-nums">{x.numero}</p>
                <div>
                  <Link
                    href={`/expedientes/${x.id}`}
                    className="text-acento text-base font-semibold hover:underline"
                  >
                    {x.titulo}
                  </Link>
                  <p className="text-tenue text-sm">
                    {x.cliente?.nombre}
                    {x.estado === "activo" ? null : (
                      <span className="text-tinta ml-3">{t(`estados.${x.estado}`)}</span>
                    )}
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
