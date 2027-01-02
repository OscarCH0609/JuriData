import type { Metadata } from "next";
import Link from "next/link";
import { CampoNumero } from "@/features/expedientes/CampoNumero";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { claseBotonPrimario, claseBotonSecundario, claseControl } from "@/components/ui/clases";
import { Campo } from "@/components/ui/Campo";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { FormularioAccion } from "@/features/configuracion/FormularioAccion";
import { puedeVer, requerirModulo } from "@/features/cuentas/contexto";
import {
  actualizarDatosExpediente,
  alternarTarea,
  cambiarEstado,
  completarEtapa,
  reabrirEtapa,
} from "@/features/expedientes/acciones";
import { obtenerMiembros } from "@/features/expedientes/consultas";
import { EtiquetaPlazo, formatoFecha } from "@/features/expedientes/EtiquetaPlazo";
import { FormularioActuacion } from "@/features/expedientes/FormularioActuacion";
import {
  ESTADOS_EXPEDIENTE,
  type EtapaExpediente,
  type Expediente,
} from "@/features/expedientes/tipos";
import type { CampoGuardado } from "@/features/procesos/esquema";
import { hoyCostaRica } from "@/lib/plazos";

type ExpedienteCompleto = Expediente & {
  cliente: { id: string; nombre: string } | null;
  contraparte: { id: string; nombre: string } | null;
  responsable: { nombre: string; correo: string } | null;
  plantilla: { id: string; nombre: string; version: number; campos: CampoGuardado[] } | null;
  etapas: EtapaExpediente[];
  actuaciones: {
    id: string;
    fecha: string;
    texto: string;
    interna: boolean;
    autor: { nombre: string } | null;
  }[];
};

async function cargar(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, membresia } = await requerirModulo("expedientes");
  const { data } = await supabase
    .from("expedientes")
    .select(
      `*, cliente:personas!expedientes_cliente_id_fkey(id, nombre),
       contraparte:personas!expedientes_contraparte_id_fkey(id, nombre),
       responsable:perfiles!expedientes_responsable_id_fkey(nombre, correo),
       plantilla:plantillas_proceso(id, nombre, version, campos),
       etapas:etapas_expediente(*),
       actuaciones(id, fecha, texto, interna, autor:perfiles(nombre))`,
    )
    .eq("id", id)
    .order("orden", { referencedTable: "etapas_expediente" })
    .order("fecha", { referencedTable: "actuaciones", ascending: false })
    .maybeSingle<ExpedienteCompleto>();
  if (!data) notFound();
  return { ...data, verCobros: puedeVer(membresia, "cobros") };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const x = await cargar((await params).id);
  return { title: `${x.numero} · ${x.titulo}` };
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[9rem_1fr] gap-4 py-2">
      <dt className="text-tenue text-sm">{etiqueta}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default async function PaginaExpediente({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const x = await cargar(id);
  const t = await getTranslations("expedientes");
  const formato = await getFormatter();
  const miembros = await obtenerMiembros();
  const hoy = hoyCostaRica();
  const vacio = t("sinDato");
  const actual = x.etapas.find((e) => !e.completada);
  const ultimaCompletada = [...x.etapas].reverse().find((e) => e.completada);
  const fecha = (f: string) =>
    formato.dateTime(formatoFecha(f), { dateStyle: "medium", timeZone: "UTC" });

  return (
    <div className="max-w-6xl">
      <EncabezadoPagina
        titulo={x.titulo}
        descripcion={`${x.numero}${x.numero_judicial ? ` · ${x.numero_judicial}` : ""} · ${t(`estados.${x.estado}`)}`}
      />

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0">
          {/* Legajo foliado */}
          <section aria-labelledby="etapas">
            <h2 id="etapas" className="text-lg font-semibold">
              {t("legajo")}
            </h2>
            <ol className="lista mt-4">
              {x.etapas.map((e) => {
                const esActual = actual?.id === e.id;
                return (
                  <li
                    key={e.id}
                    aria-current={esActual ? "step" : undefined}
                    className={`grid grid-cols-[3rem_1fr] gap-4 py-4 ${esActual ? "bg-acento/4" : ""}`}
                  >
                    <p
                      className={`font-medium tabular-nums ${esActual ? "text-acento" : "text-tenue"}`}
                    >
                      {t("folio", { numero: e.orden })}
                    </p>
                    <div>
                      <h3 className="text-base font-semibold">{e.nombre}</h3>
                      <p className="text-sm">
                        {e.completada ? (
                          <span className="text-exito">
                            {t("completadaEl", { fecha: fecha(e.completada) })}
                          </span>
                        ) : e.vencimiento ? (
                          <EtiquetaPlazo vencimiento={e.vencimiento} hoy={hoy} />
                        ) : e.inicio ? (
                          <span className="text-tenue">{t("sinPlazo")}</span>
                        ) : (
                          <span className="text-tenue">
                            {e.plazo_dias !== null
                              ? t(e.dias_habiles ? "plazoHabiles" : "plazoNaturales", {
                                  dias: e.plazo_dias,
                                })
                              : t("pendiente")}
                          </span>
                        )}
                        {e.inicio && !e.completada ? (
                          <span className="text-tenue ml-3 tabular-nums">
                            {t("iniciada", { fecha: fecha(e.inicio) })}
                          </span>
                        ) : null}
                      </p>
                      {e.descripcion ? (
                        <p className="text-tenue mt-1 text-sm">{e.descripcion}</p>
                      ) : null}
                      {e.tareas.length > 0 ? (
                        <ul className="mt-3 space-y-1">
                          {e.tareas.map((tarea, i) => (
                            <li key={i}>
                              <form action={alternarTarea} className="inline">
                                <input type="hidden" name="etapa_id" value={e.id} />
                                <input type="hidden" name="indice" value={i} />
                                <button
                                  type="submit"
                                  aria-pressed={tarea.hecha}
                                  className="flex items-start gap-2 text-left"
                                >
                                  <span
                                    aria-hidden="true"
                                    className={`rounded-control mt-1 inline-block size-4 shrink-0 border ${tarea.hecha ? "bg-exito border-exito" : "border-tenue"}`}
                                  />
                                  <span className={tarea.hecha ? "text-tenue line-through" : ""}>
                                    {tarea.texto}
                                  </span>
                                </button>
                              </form>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {esActual && x.estado === "activo" ? (
                        <form action={completarEtapa} className="mt-4">
                          <input type="hidden" name="etapa_id" value={e.id} />
                          <button type="submit" className={claseBotonPrimario}>
                            {t("completarEtapa")}
                          </button>
                        </form>
                      ) : null}
                      {ultimaCompletada?.id === e.id ? (
                        <form action={reabrirEtapa} className="mt-2">
                          <input type="hidden" name="etapa_id" value={e.id} />
                          <button type="submit" className="text-acento text-sm underline">
                            {t("reabrir")}
                          </button>
                        </form>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Bitácora */}
          <section aria-labelledby="bitacora" className="tarjeta mt-5">
            <h2 id="bitacora" className="text-lg font-semibold">
              {t("bitacora.titulo")}
            </h2>
            <div className="mt-4">
              <FormularioActuacion expedienteId={x.id} />
            </div>
            <ol className="divide-regla mt-6 divide-y">
              {x.actuaciones.map((a) => (
                <li key={a.id} className="grid gap-x-6 py-3 sm:grid-cols-[9rem_1fr]">
                  <p className="text-tenue text-sm tabular-nums">
                    {formato.dateTime(new Date(a.fecha), { dateStyle: "medium" })}
                  </p>
                  <div>
                    <p className="whitespace-pre-line">{a.texto}</p>
                    <p className="text-tenue text-sm">
                      {a.autor?.nombre}
                      {a.interna ? (
                        <span className="text-alerta ml-3">{t("bitacora.notaInterna")}</span>
                      ) : null}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-8">
          <dl className="divide-regla divide-y text-sm">
            <Dato etiqueta={t("cliente")}>
              {x.cliente ? (
                <Link href={`/clientes/${x.cliente.id}`} className="text-acento hover:underline">
                  {x.cliente.nombre}
                </Link>
              ) : (
                vacio
              )}
            </Dato>
            <Dato etiqueta={t("contraparte")}>{x.contraparte?.nombre ?? vacio}</Dato>
            <Dato etiqueta={t("oficina")}>{x.oficina ?? vacio}</Dato>
            <Dato etiqueta={t("responsable")}>
              {x.responsable?.nombre || x.responsable?.correo || vacio}
            </Dato>
            <Dato etiqueta={t("apertura")}>
              <span className="tabular-nums">{fecha(x.apertura)}</span>
            </Dato>
            <Dato etiqueta={t("honorarios")}>
              <span className="tabular-nums">
                {x.honorarios_pactados !== null
                  ? formato.number(Number(x.honorarios_pactados), {
                      style: "currency",
                      currency: "CRC",
                      currencyDisplay: "narrowSymbol",
                    })
                  : vacio}
              </span>
            </Dato>
            <Dato etiqueta={t("plantilla")}>
              {x.plantilla
                ? t("plantillaVersion", {
                    nombre: x.plantilla.nombre,
                    version: x.plantilla.version,
                  })
                : vacio}
            </Dato>
            {(x.plantilla?.campos ?? []).map((c) => (
              <Dato key={c.clave} etiqueta={c.etiqueta}>
                {x.campos[c.clave] ?? vacio}
              </Dato>
            ))}
          </dl>

          {x.verCobros ? (
            <div className="space-y-1 text-sm">
              <p className="font-semibold">{t("cobros")}</p>
              <Link href={`/cobros/acuerdos/${x.id}`} className="text-acento block hover:underline">
                {t("acuerdoHonorarios")}
              </Link>
              {x.cliente ? (
                <Link
                  href={`/cobros/clientes/${x.cliente.id}?expediente=${x.id}`}
                  className="text-acento block hover:underline"
                >
                  {t("estadoCuenta")}
                </Link>
              ) : null}
              {x.cliente ? (
                <Link
                  href={`/cobros/cargo/nuevo?cliente=${x.cliente.id}&expediente=${x.id}`}
                  className="text-acento block hover:underline"
                >
                  {t("registrarCargo")}
                </Link>
              ) : null}
            </div>
          ) : null}

          <form action={cambiarEstado} className="space-y-2">
            <input type="hidden" name="id" value={x.id} />
            <label htmlFor="estado" className="text-sm font-semibold">
              {t("estado")}
            </label>
            <div className="flex gap-2">
              <select id="estado" name="estado" defaultValue={x.estado} className={claseControl}>
                {ESTADOS_EXPEDIENTE.map((e) => (
                  <option key={e} value={e}>
                    {t(`estados.${e}`)}
                  </option>
                ))}
              </select>
              <button type="submit" className={claseBotonSecundario}>
                {t("cambiar")}
              </button>
            </div>
          </form>

          <details>
            <summary className="text-acento cursor-pointer text-sm font-semibold">
              {t("editarDatos")}
            </summary>
            <FormularioAccion
              accion={actualizarDatosExpediente}
              textoBoton={t("guardarDatos")}
              className="mt-4 space-y-4"
            >
              <input type="hidden" name="id" value={x.id} />
              <CampoNumero key={x.numero} id="numero-e" inicial={x.numero} expedienteId={x.id} />
              <Campo requerido id="titulo-e" etiqueta={t("tituloCampo")}>
                <input
                  id="titulo-e"
                  name="titulo"
                  required
                  defaultValue={x.titulo}
                  className={claseControl}
                />
              </Campo>
              <Campo id="numero_judicial-e" etiqueta={t("numeroJudicial")}>
                <input
                  id="numero_judicial-e"
                  name="numero_judicial"
                  defaultValue={x.numero_judicial ?? ""}
                  className={claseControl}
                />
              </Campo>
              <Campo id="oficina-e" etiqueta={t("oficina")}>
                <input
                  id="oficina-e"
                  name="oficina"
                  defaultValue={x.oficina ?? ""}
                  className={claseControl}
                />
              </Campo>
              <Campo requerido id="responsable-e" etiqueta={t("responsable")}>
                <select
                  id="responsable-e"
                  name="responsable_id"
                  required
                  defaultValue={x.responsable_id ?? ""}
                  className={claseControl}
                >
                  {miembros.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo id="honorarios-e" etiqueta={t("honorarios")}>
                <input
                  id="honorarios-e"
                  name="honorarios_pactados"
                  type="number"
                  min={0}
                  step="0.01"
                  defaultValue={x.honorarios_pactados ?? ""}
                  className={claseControl}
                />
              </Campo>
            </FormularioAccion>
          </details>
        </aside>
      </div>
    </div>
  );
}
