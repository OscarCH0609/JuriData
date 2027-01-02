import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Campo } from "@/components/ui/Campo";
import { claseBotonSecundario, claseControl } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { Vacio } from "@/components/ui/Vacio";
import { obtenerExpedientesOpcion } from "@/features/agenda/consultas";
import { obtenerInhabiles } from "@/features/agenda/inhabiles";
import { obtenerClientesOpcion } from "@/features/cobros/consultas";
import { FormularioAccion } from "@/features/configuracion/FormularioAccion";
import { requerirModulo } from "@/features/cuentas/contexto";
import { metadatosDeModulo } from "@/features/modulos/PaginaModulo";
import { abrirTomo, cerrarTomo, marcarNoPaso } from "@/features/protocolo/acciones";
import { AvisoIndices } from "@/features/protocolo/AvisoIndices";
import { COLUMNAS_ESCRITURA, estadoIndices, type Escritura } from "@/features/protocolo/consultas";
import { FormularioEscritura } from "@/features/protocolo/FormularioEscritura";
import { hoyCostaRica } from "@/lib/plazos";

export const generateMetadata: () => Promise<Metadata> = metadatosDeModulo("protocolo");

interface Tomo {
  id: string;
  numero: number;
  fecha_apertura: string;
  total_folios: number;
  cerrado_en: string | null;
}

export default async function PaginaProtocolo() {
  const { supabase, perfil, usuario, despachoId } = await requerirModulo("protocolo");
  if (!perfil.es_notario) notFound();
  const t = await getTranslations("protocolo");
  const tModulo = await getTranslations("modulos.protocolo");
  const formato = await getFormatter();
  const hoy = hoyCostaRica();

  const [{ data: tomos }, inhabiles] = await Promise.all([
    supabase
      .from("tomos_protocolo")
      .select("id, numero, fecha_apertura, total_folios, cerrado_en")
      .eq("notario_id", usuario.id)
      .order("numero", { ascending: false })
      .returns<Tomo[]>(),
    obtenerInhabiles(supabase, despachoId),
  ]);
  const abierto = (tomos ?? []).find((x) => !x.cerrado_en);
  const [{ data: escrituras }, pendientes, clientes, expedientes] = await Promise.all([
    supabase
      .from("escrituras")
      .select(COLUMNAS_ESCRITURA)
      .eq("notario_id", usuario.id)
      .order("fecha", { ascending: false })
      .order("numero", { ascending: false })
      .limit(30)
      .returns<Escritura[]>(),
    estadoIndices(supabase, usuario.id, hoy, inhabiles),
    obtenerClientesOpcion(),
    obtenerExpedientesOpcion(),
  ]);
  const { data: ultima } = abierto
    ? await supabase
        .from("escrituras")
        .select("numero, folio_fin")
        .eq("tomo_id", abierto.id)
        .order("numero", { ascending: false })
        .limit(1)
        .maybeSingle<{ numero: number; folio_fin: number }>()
    : { data: null };
  const fecha = (f: string) =>
    formato.dateTime(new Date(`${f}T12:00:00Z`), { dateStyle: "medium", timeZone: "UTC" });

  return (
    <div className="max-w-5xl">
      <EncabezadoPagina titulo={tModulo("titulo")} descripcion={tModulo("descripcion")} />

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_18rem]">
        <div className="min-w-0 space-y-10">
          <section aria-labelledby="nueva-escritura">
            <h2 id="nueva-escritura" className="text-lg font-semibold">
              {t("nuevaEscritura")}
            </h2>
            {abierto ? (
              <div className="mt-4">
                <p className="text-tenue mb-4 text-sm">
                  {t("enTomo", { tomo: abierto.numero, folios: abierto.total_folios })}
                </p>
                <FormularioEscritura
                  tomoId={abierto.id}
                  siguienteNumero={(ultima?.numero ?? 0) + 1}
                  folioSugerido={ultima?.folio_fin ?? 1}
                  hoy={hoy}
                  clientes={clientes}
                  expedientes={expedientes}
                />
              </div>
            ) : (
              <p className="text-tenue mt-3">{t("sinTomoAbierto")}</p>
            )}
          </section>

          <section aria-labelledby="escrituras">
            <h2 id="escrituras" className="text-lg font-semibold">
              {t("recientes")}
            </h2>
            {(escrituras ?? []).length === 0 ? (
              <Vacio texto={t("sinEscrituras")} />
            ) : (
              <ol className="mt-4">
                {(escrituras ?? []).map((e) => (
                  <li
                    key={e.id}
                    className="border-regla grid grid-cols-[4.5rem_1fr_auto] gap-4 border-t py-3"
                  >
                    <p className="text-tenue text-base font-semibold tabular-nums">
                      {t("numeroCorto", { numero: e.numero })}
                    </p>
                    <div className={e.estado === "no_paso" ? "text-tenue line-through" : ""}>
                      <p className="font-semibold">{e.acto}</p>
                      <p className="text-sm">{e.otorgantes}</p>
                      <p className="text-tenue text-xs tabular-nums">
                        {t("ubicacion", {
                          fecha: fecha(e.fecha),
                          tomo: e.tomo?.numero ?? 0,
                          desde: e.folio_inicio,
                          hasta: e.folio_fin,
                        })}
                      </p>
                    </div>
                    <div className="text-right">
                      {e.estado === "no_paso" ? (
                        <span className="text-peligro text-xs">{t("noPaso")}</span>
                      ) : (
                        <form action={marcarNoPaso}>
                          <input type="hidden" name="id" value={e.id} />
                          <button type="submit" className="text-tenue text-xs hover:underline">
                            {t("marcarNoPaso")}
                          </button>
                        </form>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="space-y-8">
          <section>
            <h2 className="text-base font-semibold">{t("indice.titulo")}</h2>
            <p className="text-tenue mt-1 text-sm">{t("indice.ayuda")}</p>
            <div className="mt-3">
              <AvisoIndices pendientes={pendientes} hoy={hoy} />
            </div>
          </section>

          <section>
            <h2 className="text-base font-semibold">{t("tomos")}</h2>
            <ul className="divide-regla mt-3 divide-y text-sm">
              {(tomos ?? []).map((x) => (
                <li key={x.id} className="flex items-baseline justify-between gap-3 py-2">
                  <span>
                    {t("tomo", { numero: x.numero })}
                    <span className="text-tenue ml-2 tabular-nums">{fecha(x.fecha_apertura)}</span>
                  </span>
                  {x.cerrado_en ? (
                    <span className="text-tenue">{t("cerrado")}</span>
                  ) : (
                    <form action={cerrarTomo}>
                      <input type="hidden" name="id" value={x.id} />
                      <button type="submit" className={claseBotonSecundario}>
                        {t("cerrarTomo")}
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
            {!abierto ? (
              <FormularioAccion
                limpiar
                accion={abrirTomo}
                textoBoton={t("abrirTomo")}
                className="mt-4 space-y-3"
              >
                <Campo requerido id="numero" etiqueta={t("numeroTomo")}>
                  <input
                    id="numero"
                    name="numero"
                    type="number"
                    min={1}
                    required
                    defaultValue={(tomos?.[0]?.numero ?? 0) + 1}
                    className={`${claseControl} tabular-nums`}
                  />
                </Campo>
                <Campo requerido id="fecha_apertura" etiqueta={t("fechaApertura")}>
                  <input
                    id="fecha_apertura"
                    name="fecha_apertura"
                    type="date"
                    required
                    defaultValue={hoy}
                    className={`${claseControl} tabular-nums`}
                  />
                </Campo>
                <Campo requerido id="total_folios" etiqueta={t("totalFolios")}>
                  <input
                    id="total_folios"
                    name="total_folios"
                    required
                    type="number"
                    min={1}
                    max={1000}
                    defaultValue={150}
                    className={`${claseControl} tabular-nums`}
                  />
                </Campo>
              </FormularioAccion>
            ) : null}
          </section>
        </aside>
      </div>
    </div>
  );
}
