import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Campo } from "@/components/ui/Campo";
import { claseControl } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { obtenerExpedientesOpcion } from "@/features/agenda/consultas";
import { registrarPago } from "@/features/cobros/acciones";
import { obtenerClientesOpcion } from "@/features/cobros/consultas";
import { METODOS_PAGO } from "@/features/cobros/constantes";
import { CamposComunes } from "@/features/cobros/FormulariosCobro";
import { FormularioAccion } from "@/features/configuracion/FormularioAccion";
import { requerirModulo } from "@/features/cuentas/contexto";
import { hoyCostaRica } from "@/lib/plazos";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("cobros");
  return { title: t("registrarPago") };
}

export default async function PaginaNuevoPago({
  searchParams,
}: {
  searchParams: Promise<{ cliente?: string; expediente?: string }>;
}) {
  const { cliente, expediente } = await searchParams;
  await requerirModulo("cobros");
  const t = await getTranslations("cobros");
  const [clientes, expedientes] = await Promise.all([
    obtenerClientesOpcion(),
    obtenerExpedientesOpcion(),
  ]);

  return (
    <div className="max-w-2xl">
      <EncabezadoPagina titulo={t("registrarPago")} descripcion={t("pagoDescripcion")} />
      <FormularioAccion
        accion={registrarPago}
        textoBoton={t("guardarPago")}
        className="mt-8 space-y-6"
      >
        <CamposComunes
          clientes={clientes}
          expedientes={expedientes}
          clienteId={cliente}
          expedienteId={expediente}
          hoy={hoyCostaRica()}
        />
        <div className="grid gap-6 sm:grid-cols-2">
          <Campo requerido id="metodo" etiqueta={t("formulario.metodo")}>
            <select
              id="metodo"
              name="metodo"
              required
              defaultValue="sinpe"
              className={claseControl}
            >
              {METODOS_PAGO.map((m) => (
                <option key={m} value={m}>
                  {t(`metodos.${m}`)}
                </option>
              ))}
            </select>
          </Campo>
          <Campo
            id="referencia"
            etiqueta={t("formulario.referencia")}
            ayuda={t("formulario.referenciaAyuda")}
          >
            <input id="referencia" name="referencia" maxLength={100} className={claseControl} />
          </Campo>
        </div>
        <Campo id="notas" etiqueta={t("formulario.notas")}>
          <textarea id="notas" name="notas" rows={2} maxLength={1000} className={claseControl} />
        </Campo>
      </FormularioAccion>
    </div>
  );
}
