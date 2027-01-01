import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { claseControl } from "@/components/ui/clases";
import { Campo } from "@/components/ui/Campo";
import { guardarDespacho } from "@/features/configuracion/acciones";
import { FormularioAccion } from "@/features/configuracion/FormularioAccion";
import { requerirAdmin } from "@/features/cuentas/contexto";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("configuracion.secciones");
  return { title: t("despacho") };
}

export default async function PaginaDespacho() {
  const t = await getTranslations("configuracion.despacho");
  const { despacho } = await requerirAdmin();

  return (
    <FormularioAccion accion={guardarDespacho} textoBoton={t("guardar")}>
      <Campo id="nombre" etiqueta={t("nombre")}>
        <input
          id="nombre"
          name="nombre"
          required
          minLength={2}
          maxLength={200}
          defaultValue={despacho.nombre}
          className={claseControl}
        />
      </Campo>
      <Campo id="cedula_juridica" etiqueta={t("cedulaJuridica")} ayuda={t("cedulaJuridicaAyuda")}>
        <input
          id="cedula_juridica"
          name="cedula_juridica"
          maxLength={20}
          defaultValue={despacho.cedula_juridica ?? ""}
          className={`${claseControl} max-w-xs`}
        />
      </Campo>
      <Campo id="direccion" etiqueta={t("direccion")}>
        <textarea
          id="direccion"
          name="direccion"
          rows={3}
          maxLength={500}
          defaultValue={despacho.direccion ?? ""}
          className={claseControl}
        />
      </Campo>
      <div className="grid gap-6 sm:grid-cols-2">
        <Campo id="telefono" etiqueta={t("telefono")}>
          <input
            id="telefono"
            name="telefono"
            type="tel"
            maxLength={30}
            defaultValue={despacho.telefono ?? ""}
            className={claseControl}
          />
        </Campo>
        <Campo id="correo" etiqueta={t("correo")}>
          <input
            id="correo"
            name="correo"
            type="email"
            defaultValue={despacho.correo ?? ""}
            className={claseControl}
          />
        </Campo>
      </div>
      <div className="grid gap-6 sm:grid-cols-3">
        <Campo id="prefijo_expediente" etiqueta={t("prefijo")} ayuda={t("prefijoAyuda")}>
          <input
            id="prefijo_expediente"
            name="prefijo_expediente"
            required
            maxLength={10}
            pattern="[A-Za-z0-9]{1,10}"
            defaultValue={despacho.prefijo_expediente}
            className={`${claseControl} uppercase`}
          />
        </Campo>
        <Campo
          id="dias_recordatorio"
          etiqueta={t("diasRecordatorio")}
          ayuda={t("diasRecordatorioAyuda")}
        >
          <input
            id="dias_recordatorio"
            name="dias_recordatorio"
            type="number"
            min={0}
            max={30}
            defaultValue={despacho.dias_recordatorio}
            className={`${claseControl} tabular-nums`}
          />
        </Campo>
        <Campo id="tasa_iva" etiqueta={t("tasaIva")} ayuda={t("tasaIvaAyuda")}>
          <input
            id="tasa_iva"
            name="tasa_iva"
            type="number"
            min={0}
            max={100}
            step="0.01"
            defaultValue={despacho.tasa_iva}
            className={`${claseControl} tabular-nums`}
          />
        </Campo>
      </div>
    </FormularioAccion>
  );
}
