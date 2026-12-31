import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { claseBotonPrimario, claseBotonSecundario } from "@/components/ui/clases";
import { obtenerInhabiles } from "@/features/agenda/inhabiles";
import { fechaLocal, horaLocal } from "@/features/agenda/fechas";
import { puedeVer, requerirModulo } from "@/features/cuentas/contexto";
import { EtiquetaPlazo } from "@/features/expedientes/EtiquetaPlazo";
import { metadatosDeModulo } from "@/features/modulos/PaginaModulo";
import { AvisoIndices } from "@/features/protocolo/AvisoIndices";
import { estadoIndices } from "@/features/protocolo/consultas";
import { aCentimos, deCentimos, type Moneda } from "@/lib/dinero";
import { hoyCostaRica, sumarDias } from "@/lib/plazos";

export const generateMetadata: () => Promise<Metadata> = metadatosDeModulo("escritorio");

interface EventoProximo {
  id: string;
  titulo: string;
  tipo: string;
  inicio: string;
  todo_el_dia: boolean;
  lugar: string | null;
  expediente_id: string | null;
}
interface EtapaVencida {
  id: string;
  nombre: string;
  vencimiento: string;
  expediente: { id: string; numero: string; titulo: string; estado: string } | null;
}

function Bloque({
  titulo,
  enlace,
  textoEnlace,
  children,
}: {
  titulo: string;
  enlace?: string;
  textoEnlace?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-regla border-t pt-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-serif text-xl font-medium">{titulo}</h2>
        {enlace && textoEnlace ? (
          <Link href={enlace} className="text-acento text-sm hover:underline">
            {textoEnlace}
          </Link>
        ) : null}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default async function PaginaEscritorio() {
  const { supabase, despachoId, membresia, perfil, usuario } = await requerirModulo("escritorio");
  const t = await getTranslations("escritorio");
  const formato = await getFormatter();
  const hoy = hoyCostaRica();
  const en7 = sumarDias(hoy, 7);
  const en14 = sumarDias(hoy, 14);
  const ver = {
    agenda: puedeVer(membresia, "agenda"),
    expedientes: puedeVer(membresia, "expedientes"),
    cobros: puedeVer(membresia, "cobros"),
    protocolo: puedeVer(membresia, "protocolo") && perfil.es_notario,
  };
  const vacia = { data: [] as never[] };

  const [eventos, vencidas, saldos, expedientes, inhabiles] = await Promise.all([
    ver.agenda
      ? supabase
          .from("eventos")
          .select("id, titulo, tipo, inicio, todo_el_dia, lugar, expediente_id")
          .eq("despacho_id", despachoId)
          .gte("inicio", `${hoy}T06:00:00Z`)
          .lt("inicio", `${sumarDias(en14, 1)}T06:00:00Z`)
          .order("inicio")
          .limit(60)
          .returns<EventoProximo[]>()
      : vacia,
    ver.expedientes
      ? supabase
          .from("etapas_expediente")
          .select(
            "id, nombre, vencimiento, expediente:expedientes!inner(id, numero, titulo, estado)",
          )
          .eq("despacho_id", despachoId)
          .is("completada", null)
          .lt("vencimiento", hoy)
          .eq("expediente.estado", "activo")
          .order("vencimiento")
          .limit(20)
          .returns<EtapaVencida[]>()
      : vacia,
    ver.cobros
      ? supabase
          .from("saldos_clientes")
          .select("moneda, saldo")
          .eq("despacho_id", despachoId)
          .returns<{ moneda: Moneda; saldo: number }[]>()
      : vacia,
    ver.expedientes
      ? supabase
          .from("expedientes")
          .select("estado, etapas:etapas_expediente(nombre, orden, completada)")
          .eq("despacho_id", despachoId)
          .eq("estado", "activo")
          .returns<
            {
              estado: string;
              etapas: { nombre: string; orden: number; completada: string | null }[];
            }[]
          >()
      : vacia,
    obtenerInhabiles(supabase, despachoId),
  ]);
  const indices = ver.protocolo ? await estadoIndices(supabase, usuario.id, hoy, inhabiles) : [];

  const lista = eventos.data ?? [];
  const vencimientos = lista.filter((e) => e.tipo === "vencimiento" && fechaLocal(e.inicio) <= en7);
  const audiencias = lista.filter((e) => e.tipo !== "vencimiento").slice(0, 8);
  const porCobrar = (["CRC", "USD"] as const)
    .map((m) => ({
      m,
      total: deCentimos(
        (saldos.data ?? [])
          .filter((s) => s.moneda === m && Number(s.saldo) > 0)
          .reduce((a, s) => a + aCentimos(s.saldo), 0),
      ),
    }))
    .filter((x) => x.total > 0);
  const porEtapa = new Map<string, number>();
  for (const x of expedientes.data ?? []) {
    const actual = [...x.etapas].sort((a, b) => a.orden - b.orden).find((e) => !e.completada);
    const clave = actual?.nombre ?? t("sinEtapa");
    porEtapa.set(clave, (porEtapa.get(clave) ?? 0) + 1);
  }
  const etapas = [...porEtapa.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const dia = (iso: string) =>
    formato.dateTime(new Date(`${fechaLocal(iso)}T12:00:00Z`), {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  const nombre = perfil.nombre?.split(" ")[0];

  return (
    <div className="max-w-6xl">
      <header className="border-regla flex flex-wrap items-end justify-between gap-4 border-b pb-6">
        <div>
          <p className="text-sepia first-letter:uppercase">
            {formato.dateTime(new Date(`${hoy}T12:00:00Z`), { dateStyle: "full", timeZone: "UTC" })}
          </p>
          <h1 className="font-serif text-4xl leading-tight font-medium">
            {nombre ? t("saludo", { nombre }) : t("saludoSinNombre")}
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          {ver.agenda ? (
            <Link href="/agenda/nuevo" className={claseBotonSecundario}>
              {t("nuevoEvento")}
            </Link>
          ) : null}
          {ver.expedientes ? (
            <Link href="/expedientes/nuevo" className={claseBotonPrimario}>
              {t("nuevoExpediente")}
            </Link>
          ) : null}
        </div>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div className="space-y-10">
          {ver.expedientes ? (
            <Bloque titulo={t("vencidas")}>
              {(vencidas.data ?? []).length === 0 ? (
                <p className="text-exito text-sm">{t("sinVencidas")}</p>
              ) : (
                <ul className="divide-regla divide-y">
                  {(vencidas.data ?? []).map((e) => (
                    <li key={e.id} className="py-2">
                      <Link
                        href={`/expedientes/${e.expediente?.id}`}
                        className="font-semibold hover:underline"
                      >
                        {e.nombre}
                      </Link>
                      <p className="text-sm">
                        <span className="text-sepia mr-3 tabular-nums">{e.expediente?.numero}</span>
                        <EtiquetaPlazo vencimiento={e.vencimiento} hoy={hoy} />
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Bloque>
          ) : null}

          {ver.agenda ? (
            <Bloque
              titulo={t("vencimientosSemana")}
              enlace="/agenda?vista=semana"
              textoEnlace={t("verAgenda")}
            >
              {vencimientos.length === 0 ? (
                <p className="text-sepia text-sm">{t("sinVencimientos")}</p>
              ) : (
                <ul className="divide-regla divide-y">
                  {vencimientos.map((e) => (
                    <li key={e.id} className="grid grid-cols-[7rem_1fr] gap-3 py-2">
                      <span
                        className={`text-sm tabular-nums ${fechaLocal(e.inicio) === hoy ? "text-peligro font-semibold" : "text-sepia"}`}
                      >
                        {fechaLocal(e.inicio) === hoy ? t("hoy") : dia(e.inicio)}
                      </span>
                      <Link
                        href={
                          e.expediente_id ? `/expedientes/${e.expediente_id}` : `/agenda/${e.id}`
                        }
                        className="hover:underline"
                      >
                        {e.titulo}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Bloque>
          ) : null}

          {ver.agenda ? (
            <Bloque titulo={t("proximos")} enlace="/agenda?vista=lista" textoEnlace={t("verTodo")}>
              {audiencias.length === 0 ? (
                <p className="text-sepia text-sm">{t("sinProximos")}</p>
              ) : (
                <ul className="divide-regla divide-y">
                  {audiencias.map((e) => (
                    <li key={e.id} className="grid grid-cols-[7rem_1fr] gap-3 py-2">
                      <span className="text-sepia text-sm tabular-nums">
                        {dia(e.inicio)}
                        {e.todo_el_dia ? null : (
                          <span className="block">{horaLocal(e.inicio)}</span>
                        )}
                      </span>
                      <span>
                        <Link href={`/agenda/${e.id}`} className="hover:underline">
                          {e.titulo}
                        </Link>
                        {e.lugar ? (
                          <span className="text-sepia block text-sm">{e.lugar}</span>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Bloque>
          ) : null}
        </div>

        <div className="space-y-10">
          {ver.cobros ? (
            <Bloque titulo={t("porCobrar")} enlace="/cobros" textoEnlace={t("verCobros")}>
              {porCobrar.length === 0 ? (
                <p className="text-sepia text-sm">{t("sinSaldos")}</p>
              ) : (
                <dl className="flex flex-wrap gap-x-10 gap-y-2">
                  {porCobrar.map(({ m, total }) => (
                    <div key={m}>
                      <dt className="sr-only">{m}</dt>
                      <dd className="font-serif text-4xl tabular-nums">
                        {formato.number(total, { style: "currency", currency: m })}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </Bloque>
          ) : null}

          {ver.protocolo ? (
            <Bloque titulo={t("indices")} enlace="/protocolo" textoEnlace={t("verProtocolo")}>
              <AvisoIndices pendientes={indices} hoy={hoy} />
            </Bloque>
          ) : null}

          {ver.expedientes ? (
            <Bloque titulo={t("porEtapa")} enlace="/expedientes" textoEnlace={t("verExpedientes")}>
              {etapas.length === 0 ? (
                <p className="text-sepia text-sm">{t("sinExpedientes")}</p>
              ) : (
                <ul className="divide-regla divide-y">
                  {etapas.map(([etapa, total]) => (
                    <li key={etapa} className="flex justify-between gap-4 py-2">
                      <span>{etapa}</span>
                      <span className="font-serif text-lg tabular-nums">{total}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Bloque>
          ) : null}
        </div>
      </div>
    </div>
  );
}
