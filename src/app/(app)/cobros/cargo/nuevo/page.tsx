import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Campo } from "@/components/ui/Campo";
import { claseControl } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { obtenerExpedientesOpcion } from "@/features/agenda/consultas";
import { registrarCargo } from "@/features/cobros/acciones";
import { obtenerClientesOpcion } from "@/features/cobros/consultas";
import { CamposComunes } from "@/features/cobros/FormulariosCobro";
import { FormularioAccion } from "@/features/configuracion/FormularioAccion";
import { requerirModulo } from "@/features/cuentas/contexto";
import { hoyCostaRica } from "@/lib/plazos";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("cobros");
  return { title: t("registrarCargo") };
}

export default async function PaginaNuevoCargo({
  searchParams,
}: {
  searchParams: Promise<{ cliente?: string; expediente?: string }>;
}) {
  const { cliente, expediente } = await searchParams;
  const { despacho } = await requerirModulo("cobros");
  const t = await getTranslations("cobros");
  const [clientes, expedientes] = await Promise.all([
    obtenerClientesOpcion(),
    obtenerExpedientesOpcion(),
  ]);

  return (
    <div className="max-w-2xl">
      <EncabezadoPagina titulo={t("registrarCargo")} descripcion={t("cargoDescripcion")} />
      <FormularioAccion
        accion={registrarCargo}
        textoBoton={t("guardarCargo")}
        className="mt-8 space-y-6"
      >
        <fieldset className="flex flex-wrap gap-6">
          <legend className="sr-only">{t("formulario.tipo")}</legend>
          <label className="flex items-center gap-2">
            <input type="radio" name="tipo" value="honorario" defaultChecked className="size-4" />
            {t("tipos.honorario")}
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="tipo" value="gasto" className="size-4" />
            {t("tipos.gasto")}
          </label>
        </fieldset>
        <Campo requerido id="descripcion" etiqueta={t("formulario.descripcion")}>
          <input
            id="descripcion"
            name="descripcion"
            required
            maxLength={300}
            placeholder={t("formulario.descripcionEjemplo")}
            className={claseControl}
          />
        </Campo>
        <CamposComunes
          clientes={clientes}
          expedientes={expedientes}
          clienteId={cliente}
          expedienteId={expediente}
          hoy={hoyCostaRica()}
        />
        <label className="flex items-center gap-2">
          <input type="checkbox" name="aplica_iva" defaultChecked className="size-4" />
          {t("formulario.aplicaIva", { tasa: Number(despacho.tasa_iva) })}
        </label>
        <p className="text-tenue -mt-4 text-sm">{t("formulario.ivaAyuda")}</p>
      </FormularioAccion>
    </div>
  );
}
