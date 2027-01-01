import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { claseBotonPrimario, claseBotonSecundario, claseControl } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { Vacio } from "@/components/ui/Vacio";
import { requerirModulo } from "@/features/cuentas/contexto";
import { metadatosDeModulo } from "@/features/modulos/PaginaModulo";
import { formatearIdentificacion, type TipoIdentificacion } from "@/lib/identificacion";

export const generateMetadata: () => Promise<Metadata> = metadatosDeModulo("clientes");

interface Fila {
  id: string;
  nombre: string;
  tipo: "fisica" | "juridica";
  tipo_identificacion: TipoIdentificacion | null;
  identificacion: string | null;
  telefono: string | null;
  canton: string | null;
}

export default async function PaginaClientes({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; relacion?: string; tipo?: string }>;
}) {
  const { q = "", relacion: relacionCruda, tipo } = await searchParams;
  const relacion = relacionCruda === "contraparte" ? "contraparte" : "cliente";
  const t = await getTranslations("clientes");
  const tModulo = await getTranslations("modulos.clientes");
  const { supabase, despachoId } = await requerirModulo("clientes");

  let consulta = supabase
    .from("personas")
    .select("id, nombre, tipo, tipo_identificacion, identificacion, telefono, canton")
    .eq("despacho_id", despachoId)
    .eq("relacion", relacion)
    .order("nombre")
    .limit(200);

  const busqueda = q.trim();
  if (busqueda) {
    // Se busca sobre las columnas normalizadas: sin tildes ni mayúsculas.
    const normal = busqueda
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase()
      .replace(/[%,()]/g, " ");
    const digitos = busqueda.replace(/[^0-9A-Za-z]/g, "").toUpperCase();
    consulta = consulta.or(
      digitos.length >= 3
        ? `nombre_normalizado.ilike.%${normal}%,identificacion_normalizada.ilike.%${digitos}%`
        : `nombre_normalizado.ilike.%${normal}%`,
    );
  }
  if (tipo === "fisica" || tipo === "juridica") consulta = consulta.eq("tipo", tipo);

  const { data } = await consulta.returns<Fila[]>();
  const filas = data ?? [];

  return (
    <div className="max-w-5xl">
      <EncabezadoPagina
        titulo={tModulo("titulo")}
        descripcion={tModulo("descripcion")}
        acciones={
          <>
            <Link href="/clientes/importar" className={claseBotonSecundario}>
              {t("importar")}
            </Link>
            <Link href={`/clientes/nuevo?relacion=${relacion}`} className={claseBotonPrimario}>
              {relacion === "cliente" ? t("nuevoCliente") : t("nuevaContraparte")}
            </Link>
          </>
        }
      />

      <nav aria-label={t("vistas")} className="mt-6">
        <ul className="border-regla flex gap-6 border-b">
          {(["cliente", "contraparte"] as const).map((r) => (
            <li key={r}>
              <Link
                href={`/clientes?relacion=${r}`}
                aria-current={relacion === r ? "page" : undefined}
                className={
                  relacion === r
                    ? "border-acento text-acento -mb-px block border-b-2 pb-2 font-semibold"
                    : "-mb-px block border-b-2 border-transparent pb-2"
                }
              >
                {t(`pestanas.${r}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <form className="mt-6 flex flex-wrap items-end gap-3" role="search">
        <input type="hidden" name="relacion" value={relacion} />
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
        <label htmlFor="tipo-filtro" className="sr-only">
          {t("filtroTipo")}
        </label>
        <select
          id="tipo-filtro"
          name="tipo"
          defaultValue={tipo ?? ""}
          className={`${claseControl} sm:w-auto!`}
        >
          <option value="">{t("todos")}</option>
          <option value="fisica">{t("fisicas")}</option>
          <option value="juridica">{t("juridicas")}</option>
        </select>
        <button type="submit" className={claseBotonSecundario}>
          {t("buscar")}
        </button>
      </form>

      {filas.length === 0 ? (
        <Vacio texto={busqueda ? t("sinResultados") : t(`vacio.${relacion}`)} />
      ) : (
        <table className="mt-6 w-full text-left">
          <caption className="sr-only">{t(`pestanas.${relacion}`)}</caption>
          <thead className="text-tenue border-regla border-b text-sm">
            <tr>
              <th scope="col" className="py-2 pr-4 font-semibold">
                {t("columnas.nombre")}
              </th>
              <th scope="col" className="py-2 pr-4 font-semibold">
                {t("columnas.identificacion")}
              </th>
              <th scope="col" className="hidden py-2 pr-4 font-semibold sm:table-cell">
                {t("columnas.telefono")}
              </th>
              <th scope="col" className="hidden py-2 font-semibold md:table-cell">
                {t("columnas.canton")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-regla divide-y">
            {filas.map((f) => (
              <tr key={f.id}>
                <td className="py-3 pr-4">
                  <Link
                    href={`/clientes/${f.id}`}
                    className="text-acento font-semibold hover:underline"
                  >
                    {f.nombre}
                  </Link>
                  <span className="text-tenue block text-sm">{t(`tipoCorto.${f.tipo}`)}</span>
                </td>
                <td className="py-3 pr-4 tabular-nums">
                  {f.identificacion
                    ? formatearIdentificacion(f.tipo_identificacion, f.identificacion)
                    : null}
                </td>
                <td className="hidden py-3 pr-4 tabular-nums sm:table-cell">{f.telefono}</td>
                <td className="hidden py-3 md:table-cell">{f.canton}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
