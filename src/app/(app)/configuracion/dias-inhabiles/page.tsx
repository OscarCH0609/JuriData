import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { claseBotonPeligro, claseControl } from "@/components/ui/clases";
import { Campo } from "@/components/ui/Campo";
import { agregarInhabil, quitarInhabil } from "@/features/agenda/acciones";
import { FormularioAccion } from "@/features/configuracion/FormularioAccion";
import { requerirAdmin } from "@/features/cuentas/contexto";
import { feriadosCostaRica, hoyCostaRica } from "@/lib/plazos";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("configuracion.secciones");
  return { title: t("diasInhabiles") };
}

export default async function PaginaDiasInhabiles() {
  const { supabase, despachoId } = await requerirAdmin();
  const t = await getTranslations("configuracion.diasInhabiles");
  const tFeriados = await getTranslations("plazos.feriados");
  const formato = await getFormatter();
  const hoy = hoyCostaRica();
  const anio = Number(hoy.slice(0, 4));
  const fecha = (f: string) =>
    formato.dateTime(new Date(`${f}T12:00:00Z`), {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });

  const { data } = await supabase
    .from("dias_inhabiles")
    .select("id, fecha, descripcion")
    .eq("despacho_id", despachoId)
    .gte("fecha", `${anio - 1}-01-01`)
    .order("fecha")
    .returns<{ id: string; fecha: string; descripcion: string }[]>();

  return (
    <div className="space-y-10">
      <p className="text-sepia">{t("ayuda")}</p>

      <FormularioAccion accion={agregarInhabil} textoBoton={t("agregar")} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo id="desde" etiqueta={t("desde")}>
            <input
              id="desde"
              name="desde"
              type="date"
              required
              className={`${claseControl} tabular-nums`}
            />
          </Campo>
          <Campo id="hasta" etiqueta={t("hasta")} ayuda={t("hastaAyuda")}>
            <input id="hasta" name="hasta" type="date" className={`${claseControl} tabular-nums`} />
          </Campo>
        </div>
        <Campo id="descripcion" etiqueta={t("descripcion")}>
          <input
            id="descripcion"
            name="descripcion"
            maxLength={200}
            placeholder={t("descripcionEjemplo")}
            className={claseControl}
          />
        </Campo>
      </FormularioAccion>

      <section>
        <h2 className="font-serif text-2xl font-medium">{t("delDespacho")}</h2>
        {(data ?? []).length === 0 ? (
          <p className="text-sepia mt-3">{t("ninguno")}</p>
        ) : (
          <ul className="divide-regla border-regla mt-3 divide-y border-t border-b">
            {(data ?? []).map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-4 py-2">
                <span>
                  <span className="tabular-nums">{fecha(d.fecha)}</span>
                  {d.descripcion ? <span className="text-sepia ml-3">{d.descripcion}</span> : null}
                </span>
                <form action={quitarInhabil}>
                  <input type="hidden" name="id" value={d.id} />
                  <button type="submit" className={claseBotonPeligro}>
                    {t("quitar")}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="font-serif text-2xl font-medium">{t("feriados", { anio })}</h2>
        <p className="text-sepia mt-1 text-sm">{t("feriadosAyuda")}</p>
        <ul className="divide-regla mt-3 divide-y">
          {feriadosCostaRica(anio).map((f) => (
            <li key={f.fecha} className="flex justify-between gap-4 py-2">
              <span className="tabular-nums">{fecha(f.fecha)}</span>
              <span className="text-sepia">{tFeriados(f.nombre)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
