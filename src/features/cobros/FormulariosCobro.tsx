import { getTranslations } from "next-intl/server";
import { Campo } from "@/components/ui/Campo";
import { claseControl } from "@/components/ui/clases";

/** Campos comunes de cargos y pagos (componente de servidor). */
export async function CamposComunes({
  clientes,
  expedientes,
  clienteId,
  expedienteId,
  hoy,
}: {
  clientes: { id: string; nombre: string }[];
  expedientes: { id: string; nombre: string }[];
  clienteId?: string;
  expedienteId?: string;
  hoy: string;
}) {
  const t = await getTranslations("cobros.formulario");
  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2">
        <Campo requerido id="cliente_id" etiqueta={t("cliente")}>
          <select
            id="cliente_id"
            name="cliente_id"
            required
            defaultValue={clienteId ?? ""}
            className={claseControl}
          >
            <option value="" disabled>
              {t("elegirCliente")}
            </option>
            {clientes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo id="expediente_id" etiqueta={t("expediente")}>
          <select
            id="expediente_id"
            name="expediente_id"
            defaultValue={expedienteId ?? ""}
            className={claseControl}
          >
            <option value="">{t("sinExpediente")}</option>
            {expedientes.map((x) => (
              <option key={x.id} value={x.id}>
                {x.nombre}
              </option>
            ))}
          </select>
        </Campo>
      </div>
      <div className="grid gap-6 sm:grid-cols-3">
        <Campo requerido id="fecha" etiqueta={t("fecha")}>
          <input
            id="fecha"
            name="fecha"
            type="date"
            required
            defaultValue={hoy}
            className={`${claseControl} tabular-nums`}
          />
        </Campo>
        <Campo requerido id="moneda" etiqueta={t("moneda")}>
          <select id="moneda" name="moneda" required defaultValue="CRC" className={claseControl}>
            <option value="CRC">{t("monedas.CRC")}</option>
            <option value="USD">{t("monedas.USD")}</option>
          </select>
        </Campo>
        <Campo requerido id="monto" etiqueta={t("monto")}>
          <input
            id="monto"
            name="monto"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            required
            className={`${claseControl} tabular-nums`}
          />
        </Campo>
      </div>
    </>
  );
}
