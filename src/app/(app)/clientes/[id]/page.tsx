import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { claseBotonPeligro, claseBotonSecundario } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { Mensaje } from "@/components/ui/Mensaje";
import { eliminarPersona } from "@/features/clientes/acciones";
import { obtenerPersona } from "@/features/clientes/consultas";
import { SeccionFotos } from "@/features/clientes/SeccionFotos";
import { requerirModulo } from "@/features/cuentas/contexto";
import { formatearIdentificacion } from "@/lib/identificacion";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const persona = await obtenerPersona((await params).id);
  return { title: persona.nombre };
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[10rem_1fr] gap-4 py-3">
      <dt className="text-tenue text-sm">{etiqueta}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default async function PaginaPersona({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const { esAdmin, supabase, membresia, despachoId } = await requerirModulo("clientes");
  const persona = await obtenerPersona(id);
  const t = await getTranslations("clientes");
  const tf = await getTranslations("clientes.formulario");
  const formato = await getFormatter();
  const vacio = t("sinDato");

  const verExpedientes = membresia.es_admin || membresia.permisos.includes("expedientes");
  const { data: expedientes } = verExpedientes
    ? await supabase
        .from("expedientes")
        .select("id, numero, titulo, estado")
        .or(`cliente_id.eq.${persona.id},contraparte_id.eq.${persona.id}`)
        .order("creado_en", { ascending: false })
        .returns<{ id: string; numero: string; titulo: string; estado: string }[]>()
    : { data: [] };

  const tieneExpedientes = (expedientes ?? []).length > 0;
  const ubicacion = [persona.distrito, persona.canton, persona.provincia]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="max-w-3xl">
      <EncabezadoPagina
        titulo={persona.nombre}
        descripcion={`${tf(`relaciones.${persona.relacion}`)} · ${tf(`tipos.${persona.tipo}`)}`}
        acciones={
          <Link href={`/clientes/${persona.id}/editar`} className={claseBotonSecundario}>
            {t("editar")}
          </Link>
        }
      />

      <dl className="divide-regla mt-6 divide-y">
        <Dato etiqueta={tf("numero")}>
          <span className="tabular-nums">
            {persona.identificacion
              ? `${formatearIdentificacion(persona.tipo_identificacion, persona.identificacion)} · ${
                  persona.tipo_identificacion
                    ? tf(`tiposIdentificacion.${persona.tipo_identificacion}`)
                    : ""
                }`
              : vacio}
          </span>
        </Dato>
        {persona.tipo === "fisica" ? (
          <Dato etiqueta={tf("estadoCivil")}>
            {persona.estado_civil ? tf(`estadosCiviles.${persona.estado_civil}`) : vacio}
          </Dato>
        ) : null}
        <Dato etiqueta={tf("telefono")}>
          {persona.telefono ? (
            <a
              href={`tel:${persona.telefono}`}
              className="text-acento tabular-nums hover:underline"
            >
              {persona.telefono}
            </a>
          ) : (
            vacio
          )}
        </Dato>
        <Dato etiqueta={tf("correo")}>
          {persona.correo ? (
            <a href={`mailto:${persona.correo}`} className="text-acento hover:underline">
              {persona.correo}
            </a>
          ) : (
            vacio
          )}
        </Dato>
        <Dato etiqueta={tf("ubicacion")}>{ubicacion || vacio}</Dato>
        <Dato etiqueta={tf("direccion")}>{persona.direccion ?? vacio}</Dato>
        <Dato etiqueta={tf("ocupacion")}>{persona.ocupacion ?? vacio}</Dato>
        <Dato etiqueta={t("registrado")}>
          <span className="tabular-nums">
            {formato.dateTime(new Date(persona.creado_en), { dateStyle: "long" })}
          </span>
        </Dato>
      </dl>

      {error === "fotos" ? (
        <div className="mt-5">
          <Mensaje tipo="error" texto={t("fotos.errores.alCrear")} />
        </div>
      ) : null}
      <SeccionFotos despachoId={despachoId} personaId={persona.id} />

      {verExpedientes ? (
        <section className="tarjeta mt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="text-lg font-semibold">{t("expedientes")}</h2>
            {persona.relacion === "cliente" ? (
              <Link
                href={`/expedientes/nuevo?cliente=${persona.id}`}
                className="text-acento font-semibold hover:underline"
              >
                {t("nuevoExpediente")}
              </Link>
            ) : null}
          </div>
          {(expedientes ?? []).length === 0 ? (
            <p className="text-tenue mt-3">{t("sinExpedientes")}</p>
          ) : (
            <ul className="divide-regla mt-3 divide-y">
              {(expedientes ?? []).map((x) => (
                <li key={x.id} className="grid grid-cols-[8rem_1fr] gap-4 py-2">
                  <span className="text-tenue font-semibold tabular-nums">{x.numero}</span>
                  <Link href={`/expedientes/${x.id}`} className="text-acento hover:underline">
                    {x.titulo}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {persona.notas ? (
        <section className="tarjeta mt-5">
          <h2 className="text-lg font-semibold">{tf("notas")}</h2>
          <p className="mt-3 whitespace-pre-line">{persona.notas}</p>
        </section>
      ) : null}

      {esAdmin && tieneExpedientes ? (
        <p className="tarjeta text-tenue mt-5 text-sm">{t("noEliminable")}</p>
      ) : esAdmin ? (
        <form action={eliminarPersona} className="tarjeta mt-5">
          <input type="hidden" name="id" value={persona.id} />
          <button type="submit" className={claseBotonPeligro}>
            {t("eliminar")}
          </button>
          <p className="text-tenue mt-1 text-sm">{t("eliminarAyuda")}</p>
          {error && error !== "fotos" ? (
            <div className="mt-4">
              <Mensaje
                tipo="error"
                texto={error === "tieneExpedientes" ? t("noEliminable") : t("errorEliminar")}
              />
            </div>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}
