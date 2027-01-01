import { CalendarPlusIcon, PlusIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { claseBotonPrimario, claseBotonSecundario } from "@/components/ui/clases";
import { fechaLocal, horaLocal } from "@/features/agenda/fechas";
import { obtenerInhabiles } from "@/features/agenda/inhabiles";
import { puedeVer, requerirModulo } from "@/features/cuentas/contexto";
import {
  cobradoPorMes,
  eventosProximos,
  expedientesRecientes,
  plazosDeEtapas,
  type PlazoDeEtapa,
} from "@/features/escritorio/consultas";
import { metadatosDeModulo } from "@/features/modulos/PaginaModulo";
import { colorDeArea } from "@/features/plazos/colores";
import { columnaDeFin, diasVisibles, posicionDePlazo } from "@/features/plazos/construir";
import { LineaDePlazos, type FilaDePlazo } from "@/features/plazos/LineaDePlazos";
import { AvisoIndices } from "@/features/protocolo/AvisoIndices";
import { estadoIndices } from "@/features/protocolo/consultas";
import { aCentimos, deCentimos, type Moneda } from "@/lib/dinero";
import { hoyCostaRica, type Fecha } from "@/lib/plazos";

export const generateMetadata: () => Promise<Metadata> = metadatosDeModulo("escritorio");

const MAX_FILAS = 12;
const claseTitulo = "font-semibold tracking-tight";
const claseVerMas = "shrink-0 text-tenue hover:text-tinta text-sm";

export default async function PaginaEscritorio() {
  const { supabase, despachoId, membresia, perfil, usuario } = await requerirModulo("escritorio");
  const t = await getTranslations("escritorio");
  const formato = await getFormatter();
  const hoy = hoyCostaRica();
  const ver = {
    agenda: puedeVer(membresia, "agenda"),
    expedientes: puedeVer(membresia, "expedientes"),
    cobros: puedeVer(membresia, "cobros"),
    protocolo: puedeVer(membresia, "protocolo") && perfil.es_notario,
  };
  const inhabiles = await obtenerInhabiles(supabase, despachoId);
  const dias = diasVisibles(hoy, inhabiles);
  const ultimo = dias[dias.length - 1]!;

  const [etapas, eventos, recientes, areas, saldos, cobrado, indices] = await Promise.all([
    ver.expedientes ? plazosDeEtapas(supabase, despachoId, hoy, ultimo) : null,
    ver.agenda ? eventosProximos(supabase, despachoId, hoy, ultimo) : [],
    ver.expedientes ? expedientesRecientes(supabase, despachoId) : null,
    supabase
      .from("areas_practica")
      .select("id, nombre")
      .eq("despacho_id", despachoId)
      .order("orden")
      .order("nombre")
      .returns<{ id: string; nombre: string }[]>()
      .then((r) => r.data ?? []),
    ver.cobros
      ? supabase
          .from("saldos_clientes")
          .select("moneda, saldo, cliente_id")
          .eq("despacho_id", despachoId)
          .gt("saldo", 0)
          .returns<{ moneda: Moneda; saldo: number; cliente_id: string }[]>()
          .then((r) => r.data ?? [])
      : [],
    ver.cobros ? cobradoPorMes(supabase, despachoId, hoy) : [],
    ver.protocolo ? estadoIndices(supabase, usuario.id, hoy, inhabiles) : [],
  ]);

  const dia = (f: Fecha) =>
    formato.dateTime(new Date(`${f}T12:00:00Z`), {
      weekday: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  const diaConMes = (f: Fecha) =>
    formato.dateTime(new Date(`${f}T12:00:00Z`), {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });

  const filaDeEtapa = (e: PlazoDeEtapa): FilaDePlazo => ({
    id: e.id,
    titular: e.expediente.cliente?.nombre ?? e.expediente.titulo,
    actuacion: e.nombre,
    fecha:
      e.inicio && e.inicio !== e.vencimiento
        ? t("rango", { inicio: diaConMes(e.inicio), fin: diaConMes(e.vencimiento) })
        : diaConMes(e.vencimiento),
    color: colorDeArea(e.expediente.area_id, areas),
    ...posicionDePlazo(e, dias),
    estado: e.vencimiento < hoy ? "vencido" : e.vencimiento === hoy ? "hoy" : "pendiente",
    href: `/expedientes/${e.expediente.id}`,
  });

  // Los vencimientos ligados a una etapa ya salen como barra de esa etapa.
  const proximas = [
    ...(etapas?.proximos ?? []).map((e) => ({ orden: e.vencimiento, fila: filaDeEtapa(e) })),
    ...eventos
      .filter((e) => !(etapas && e.tipo === "vencimiento" && e.etapa_id))
      .map((e) => {
        const f = fechaLocal(e.inicio);
        const hora = e.todo_el_dia ? "" : horaLocal(e.inicio);
        const columna = columnaDeFin(f, dias);
        // En día inhábil no hay columna propia: se escribe también el día.
        const momento = [dias.includes(f) ? "" : dia(f), hora].filter(Boolean).join(" ");
        const fila: FilaDePlazo = {
          id: e.id,
          titular: e.expediente?.cliente?.nombre ?? e.persona?.nombre ?? t("sinTitular"),
          actuacion: e.titulo,
          fecha: hora ? t("cuando", { dia: diaConMes(f), hora }) : diaConMes(f),
          color: colorDeArea(e.expediente?.area_id ?? null, areas),
          inicio: columna,
          fin: columna,
          estado: f === hoy && e.tipo === "vencimiento" ? "hoy" : "pendiente",
          href: `/agenda/${e.id}`,
          cita:
            e.tipo === "vencimiento"
              ? undefined
              : {
                  momento,
                  tipo: e.tipo === "audiencia" || e.tipo === "firma" ? e.tipo : "reunion",
                },
        };
        return { orden: `${f} ${hora}`, fila };
      }),
  ].sort((a, b) => a.orden.localeCompare(b.orden));

  const vencidos = (etapas?.vencidos ?? []).map(filaDeEtapa);
  const filas = [...vencidos, ...proximas.map((p) => p.fila)].slice(0, MAX_FILAS);
  const totalVencidos = etapas?.totalVencidos ?? 0;
  const sinMostrar =
    totalVencidos -
    vencidos.length +
    (etapas ? etapas.totalProximos - etapas.proximos.length : 0) +
    (vencidos.length + proximas.length - filas.length);
  const vencenHoy = proximas.filter((p) => p.fila.estado === "hoy").length;

  const porCobrar = (["CRC", "USD"] as const)
    .map((m) => ({
      m,
      total: deCentimos(
        saldos.filter((s) => s.moneda === m).reduce((a, s) => a + aCentimos(s.saldo), 0),
      ),
    }))
    .filter((x) => x.total > 0);
  const maximo = Math.max(...cobrado.map((c) => c.total), 1);
  const nombre = perfil.nombre?.split(" ")[0];

  return (
    <div>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {nombre ? t("saludo", { nombre }) : t("saludoSinNombre")}
          </h1>
          <p className="text-tenue mt-1 first-letter:uppercase">
            {formato.dateTime(new Date(`${hoy}T12:00:00Z`), { dateStyle: "full", timeZone: "UTC" })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {ver.agenda ? (
            <Link href="/agenda/nuevo" className={claseBotonSecundario}>
              <CalendarPlusIcon size={18} aria-hidden />
              {t("nuevoEvento")}
            </Link>
          ) : null}
          {ver.expedientes ? (
            <Link href="/expedientes/nuevo" className={claseBotonPrimario}>
              <PlusIcon size={18} aria-hidden />
              {t("nuevoExpediente")}
            </Link>
          ) : null}
        </div>
      </header>

      {ver.agenda || ver.expedientes ? (
        <section aria-labelledby="plazos" className="mt-7">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <div className="flex flex-wrap items-baseline gap-x-4">
              <h2 id="plazos" className={claseTitulo}>
                {t("plazos")}
              </h2>
              {etapas ? (
                <p className="text-sm">
                  <span className={totalVencidos > 0 ? "text-peligro font-medium" : "text-exito"}>
                    {totalVencidos > 0 ? t("verVencidos", { n: totalVencidos }) : t("todoAlDia")}
                  </span>
                  {vencenHoy > 0 ? (
                    <span className="text-acento ml-4 font-medium">
                      {t("venceHoy", { n: vencenHoy })}
                    </span>
                  ) : null}
                </p>
              ) : null}
            </div>
            {ver.agenda ? (
              <Link href="/agenda?vista=lista" className={claseVerMas}>
                {t("verAgenda")}
              </Link>
            ) : null}
          </div>
          {filas.length > 0 ? (
            <LineaDePlazos
              dias={dias.map(dia)}
              hoy={dias.includes(hoy) ? dias.indexOf(hoy) : null}
              filas={filas}
            />
          ) : (
            <p className="tarjeta text-tenue text-sm">{t("sinPlazos")}</p>
          )}
          {sinMostrar > 0 ? (
            <p className="text-tenue mt-2 text-sm">{t("masPlazos", { n: sinMostrar })}</p>
          ) : null}
        </section>
      ) : null}

      <div className="mt-8 flex flex-col gap-8 xl:flex-row">
        {recientes ? (
          <section aria-labelledby="recientes" className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="recientes" className={claseTitulo}>
                {t("recientes")}
              </h2>
              {recientes.total > 0 ? (
                <Link href="/expedientes" className={claseVerMas}>
                  {t("verTodos", { n: recientes.total })}
                </Link>
              ) : null}
            </div>
            {recientes.lista.length === 0 ? (
              <p className="tarjeta text-tenue mt-3 text-sm">{t("sinExpedientes")}</p>
            ) : (
              <table className="mt-2 w-full text-left text-sm">
                <thead className="text-tenue">
                  <tr>
                    <th scope="col" className="py-2 pr-4 font-medium">
                      {t("cliente")}
                    </th>
                    <th scope="col" className="hidden py-2 pr-4 font-medium md:table-cell">
                      {t("area")}
                    </th>
                    <th scope="col" className="hidden py-2 pr-4 font-medium sm:table-cell">
                      {t("avance")}
                    </th>
                    <th scope="col" className="py-2 pr-4 font-medium">
                      {t("etapa")}
                    </th>
                    <th scope="col" className="hidden py-2 font-medium lg:table-cell">
                      {t("responsable")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recientes.lista.map((x) => {
                    const orden = [...x.etapas].sort((a, b) => a.orden - b.orden);
                    const hechas = orden.filter((e) => e.completada).length;
                    const area = areas.find((a) => a.id === x.area_id);
                    const color = `var(--color-${colorDeArea(x.area_id, areas)})`;
                    return (
                      <tr key={x.id} className="border-regla hover:bg-fondo/60 relative border-t">
                        <td className="py-3 pr-4">
                          <Link
                            href={`/expedientes/${x.id}`}
                            className="font-medium after:absolute after:inset-0"
                          >
                            {x.cliente?.nombre ?? x.titulo}
                          </Link>
                          <span className="text-tenue block">{x.titulo}</span>
                        </td>
                        <td className="hidden py-3 pr-4 md:table-cell">
                          {area ? (
                            <span className="flex items-center gap-2">
                              <span
                                aria-hidden
                                className="size-2 shrink-0 rounded-[3px]"
                                style={{ background: color }}
                              />
                              {area.nombre}
                            </span>
                          ) : null}
                        </td>
                        <td className="hidden py-3 pr-4 sm:table-cell">
                          <span className="sr-only">
                            {t("avanceDe", { hechas, total: orden.length })}
                          </span>
                          <span aria-hidden className="flex w-20 gap-0.5">
                            {orden.map((e) => (
                              <span
                                key={e.orden}
                                className="bg-regla h-1 min-w-0 flex-1 rounded-full"
                                style={e.completada ? { background: color } : undefined}
                              />
                            ))}
                          </span>
                        </td>
                        <td className="py-3 pr-4">
                          {orden.find((e) => !e.completada)?.nombre ?? t("sinEtapa")}
                        </td>
                        <td className="hidden py-3 lg:table-cell">
                          {x.responsable?.nombre || x.responsable?.correo}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>
        ) : null}

        {ver.cobros || ver.protocolo ? (
          <div className="space-y-6 xl:w-88 xl:shrink-0">
            {ver.cobros ? (
              <section aria-labelledby="por-cobrar" className="tarjeta">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 id="por-cobrar" className={claseTitulo}>
                    {t("porCobrar")}
                  </h2>
                  <Link href="/cobros" className={claseVerMas}>
                    {t("verCobros")}
                  </Link>
                </div>
                {porCobrar.length === 0 ? (
                  <p className="text-tenue mt-2 text-sm">{t("sinSaldos")}</p>
                ) : (
                  <>
                    {porCobrar.map(({ m, total }) => (
                      <p
                        key={m}
                        className="mt-2 text-2xl font-semibold tracking-tight tabular-nums"
                      >
                        {formato.number(total, {
                          style: "currency",
                          currency: m,
                          currencyDisplay: "narrowSymbol",
                        })}
                      </p>
                    ))}
                    <p className="text-tenue mt-1 text-sm">
                      {t("clientesConSaldo", {
                        n: new Set(saldos.map((s) => s.cliente_id)).size,
                      })}
                    </p>
                  </>
                )}
                {cobrado.some((c) => c.total > 0) ? (
                  <figure className="mt-5">
                    <figcaption className="text-tenue text-sm">{t("cobradoPorMes")}</figcaption>
                    <ol className="mt-3 grid h-36 grid-cols-6 gap-2 text-center text-xs">
                      {cobrado.map(({ mes, total }, i) => (
                        <li key={mes} className="flex flex-col justify-end gap-1.5">
                          <span className="tabular-nums">
                            {formato.number(total, {
                              notation: "compact",
                              maximumFractionDigits: 1,
                            })}
                          </span>
                          <span
                            aria-hidden
                            className={`rounded-md ${i === cobrado.length - 1 ? "bg-acento" : "bg-tenue/25"}`}
                            style={{ height: `${Math.max(2, (total / maximo) * 88)}px` }}
                          />
                          <span className="text-tenue order-last">
                            {formato.dateTime(new Date(`${mes}-15T12:00:00Z`), {
                              month: "short",
                              timeZone: "UTC",
                            })}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </figure>
                ) : null}
              </section>
            ) : null}

            {ver.protocolo ? (
              <section aria-labelledby="indices" className="tarjeta">
                <div className="mb-2 flex items-baseline justify-between gap-4">
                  <h2 id="indices" className={claseTitulo}>
                    {t("indices")}
                  </h2>
                  <Link href="/protocolo" className={claseVerMas}>
                    {t("verProtocolo")}
                  </Link>
                </div>
                <AvisoIndices pendientes={indices} hoy={hoy} />
              </section>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
