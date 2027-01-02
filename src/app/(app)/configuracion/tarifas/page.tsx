import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Campo } from "@/components/ui/Campo";
import { claseBotonPeligro, claseControl } from "@/components/ui/clases";
import { eliminarTabla, guardarTabla } from "@/features/cobros/acciones";
import { FormularioAccion } from "@/features/configuracion/FormularioAccion";
import { requerirAdmin } from "@/features/cuentas/contexto";
import { escribirTramos, type Tramo } from "@/lib/tarifas";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("configuracion.secciones");
  return { title: t("tarifas") };
}

interface Tabla {
  id: string;
  nombre: string;
  tipo: "honorarios" | "timbres";
  tramos: Tramo[];
  minimo: number;
  notas: string | null;
}

async function CamposTabla({ tabla }: { tabla?: Tabla }) {
  const t = await getTranslations("configuracion.tarifas");
  const sufijo = tabla?.id ?? "nueva";
  return (
    <>
      {tabla ? <input type="hidden" name="id" value={tabla.id} /> : null}
      <div className="grid gap-4 sm:grid-cols-[1fr_10rem_10rem]">
        <Campo requerido id={`nombre-${sufijo}`} etiqueta={t("nombre")}>
          <input
            id={`nombre-${sufijo}`}
            name="nombre"
            required
            maxLength={120}
            defaultValue={tabla?.nombre}
            className={claseControl}
          />
        </Campo>
        <Campo requerido id={`tipo-${sufijo}`} etiqueta={t("tipo")}>
          <select
            id={`tipo-${sufijo}`}
            name="tipo"
            required
            defaultValue={tabla?.tipo ?? "honorarios"}
            className={claseControl}
          >
            <option value="honorarios">{t("tipos.honorarios")}</option>
            <option value="timbres">{t("tipos.timbres")}</option>
          </select>
        </Campo>
        <Campo requerido id={`minimo-${sufijo}`} etiqueta={t("minimo")}>
          <input
            id={`minimo-${sufijo}`}
            name="minimo"
            required
            type="number"
            min={0}
            step="0.01"
            defaultValue={tabla?.minimo ?? 0}
            className={`${claseControl} tabular-nums`}
          />
        </Campo>
      </div>
      <Campo requerido id={`tramos-${sufijo}`} etiqueta={t("tramos")} ayuda={t("tramosAyuda")}>
        <textarea
          id={`tramos-${sufijo}`}
          name="tramos"
          required
          rows={5}
          defaultValue={tabla ? escribirTramos(tabla.tramos) : ""}
          placeholder={t("tramosEjemplo")}
          className={`${claseControl} font-mono text-sm`}
        />
      </Campo>
      <Campo id={`notas-${sufijo}`} etiqueta={t("fuente")} ayuda={t("fuenteAyuda")}>
        <input
          id={`notas-${sufijo}`}
          name="notas"
          maxLength={1000}
          defaultValue={tabla?.notas ?? ""}
          className={claseControl}
        />
      </Campo>
    </>
  );
}

export default async function PaginaTarifas() {
  const { supabase, despachoId } = await requerirAdmin();
  const t = await getTranslations("configuracion.tarifas");
  const { data: tablas } = await supabase
    .from("tablas_tarifas")
    .select("id, nombre, tipo, tramos, minimo, notas")
    .eq("despacho_id", despachoId)
    .order("tipo")
    .order("nombre")
    .returns<Tabla[]>();

  return (
    <div className="space-y-10">
      <p className="text-tenue max-w-prose">{t("ayuda")}</p>
      {(tablas ?? []).map((tabla) => (
        <section key={tabla.id} className="tarjeta">
          <FormularioAccion accion={guardarTabla} textoBoton={t("guardar")} className="space-y-4">
            <CamposTabla tabla={tabla} />
          </FormularioAccion>
          <form action={eliminarTabla} className="mt-3">
            <input type="hidden" name="id" value={tabla.id} />
            <button type="submit" className={claseBotonPeligro}>
              {t("eliminar")}
            </button>
          </form>
        </section>
      ))}
      <section className="tarjeta">
        <h2 className="text-lg font-semibold">{t("nueva")}</h2>
        <FormularioAccion
          limpiar
          accion={guardarTabla}
          textoBoton={t("crear")}
          className="mt-4 space-y-4"
        >
          <CamposTabla />
        </FormularioAccion>
      </section>
    </div>
  );
}
