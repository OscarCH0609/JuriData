import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { claseBotonPrimario, claseBotonSecundario } from "@/components/ui/clases";
import { Mensaje } from "@/components/ui/Mensaje";
import { obtenerContexto } from "@/features/cuentas/contexto";
import { desconectarGoogle, sincronizarAhora } from "@/features/google/acciones";
import { calendarConfigurado } from "@/features/google/api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("configuracion.secciones");
  return { title: t("integraciones") };
}

const ERRORES = [
  "estado",
  "cancelado",
  "sinRefresh",
  "alcance",
  "servidor",
  "google",
  "configuracion",
] as const;

export default async function PaginaIntegraciones({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; conectado?: string }>;
}) {
  const sp = await searchParams;
  const t = await getTranslations("configuracion.integraciones");
  const formato = await getFormatter();
  const { supabase, usuario } = await obtenerContexto();
  const { data: conexion } = await supabase
    .from("integraciones_google")
    .select("correo_google, calendario_dedicado, ultima_sincronizacion, ultimo_error")
    .eq("usuario_id", usuario.id)
    .maybeSingle<{
      correo_google: string | null;
      calendario_dedicado: boolean;
      ultima_sincronizacion: string | null;
      ultimo_error: string | null;
    }>();
  const error = ERRORES.find((e) => e === sp.error);

  return (
    <div className="space-y-6">
      {sp.conectado ? <Mensaje tipo="exito" texto={t("conectadoOk")} /> : null}
      {error ? <Mensaje tipo="error" texto={t(`errores.${error}`)} /> : null}

      <section className="border-regla border-t border-b py-6">
        <h2 className="font-serif text-2xl font-medium">{t("calendar")}</h2>
        <p className="text-sepia mt-1 max-w-prose">{t("calendarDescripcion")}</p>

        {conexion ? (
          <div className="mt-5 space-y-4">
            <dl className="divide-regla divide-y text-sm">
              <div className="grid grid-cols-[10rem_1fr] gap-4 py-2">
                <dt className="text-sepia">{t("cuenta")}</dt>
                <dd>{conexion.correo_google ?? t("cuentaDesconocida")}</dd>
              </div>
              <div className="grid grid-cols-[10rem_1fr] gap-4 py-2">
                <dt className="text-sepia">{t("calendario")}</dt>
                <dd>
                  {conexion.calendario_dedicado
                    ? t("calendarioDedicado")
                    : t("calendarioPrincipal")}
                </dd>
              </div>
              <div className="grid grid-cols-[10rem_1fr] gap-4 py-2">
                <dt className="text-sepia">{t("ultimaSincronizacion")}</dt>
                <dd className="tabular-nums">
                  {conexion.ultima_sincronizacion
                    ? formato.dateTime(new Date(conexion.ultima_sincronizacion), {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })
                    : t("nunca")}
                </dd>
              </div>
            </dl>
            {conexion.ultimo_error ? (
              <Mensaje tipo="error" texto={t("errorSincronizacion")} />
            ) : null}
            <div className="flex flex-wrap gap-3">
              <form action={sincronizarAhora}>
                <button type="submit" className={claseBotonSecundario}>
                  {t("sincronizar")}
                </button>
              </form>
              <form action={desconectarGoogle}>
                <button type="submit" className={claseBotonSecundario}>
                  {t("desconectar")}
                </button>
              </form>
            </div>
            <p className="text-sepia max-w-prose text-sm">{t("comoFunciona")}</p>
          </div>
        ) : calendarConfigurado() ? (
          <div className="mt-5 space-y-3">
            {/* Enlace normal (no fetch): Google necesita una navegación completa. */}
            <a href="/api/google/calendar/conectar" className={claseBotonPrimario}>
              {t("conectar")}
            </a>
            <p className="text-sepia max-w-prose text-sm">{t("permisos")}</p>
          </div>
        ) : (
          <p className="text-sepia mt-5 text-sm">{t("noConfigurado")}</p>
        )}
      </section>
    </div>
  );
}
