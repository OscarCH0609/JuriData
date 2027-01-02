"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Campo } from "@/components/ui/Campo";
import { claseControl } from "@/components/ui/clases";
import { TIPOS_ACUERDO } from "./constantes";

/** Tipo de acuerdo y su valor: un porcentaje en cuota litis, un monto en los demás. */
export function CamposAcuerdo({
  inicial,
}: {
  inicial: { tipo: string; moneda: string; monto: number | null; porcentaje: number | null } | null;
}) {
  const t = useTranslations("cobros.acuerdo");
  const tf = useTranslations("cobros.formulario");
  const [tipo, setTipo] = useState(inicial?.tipo ?? "fijo");

  return (
    <>
      <fieldset>
        <legend className="text-sm font-semibold">{t("tipo")}</legend>
        <div className="mt-2 space-y-2">
          {TIPOS_ACUERDO.map((opcion) => (
            <label key={opcion} className="flex items-start gap-2">
              <input
                type="radio"
                name="tipo"
                value={opcion}
                checked={tipo === opcion}
                onChange={() => setTipo(opcion)}
                className="mt-1 size-4"
              />
              <span>
                {t(`tipos.${opcion}`)}
                <span className="text-tenue block text-sm">{t(`tiposAyuda.${opcion}`)}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {tipo === "cuota_litis" ? (
        <div className="sm:w-1/3">
          <Campo requerido id="porcentaje" etiqueta={t("porcentaje")}>
            <input
              id="porcentaje"
              name="porcentaje"
              type="number"
              min={0.01}
              max={100}
              step="0.01"
              required
              defaultValue={inicial?.porcentaje ?? ""}
              className={`${claseControl} tabular-nums`}
            />
          </Campo>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          <Campo requerido id="moneda" etiqueta={tf("moneda")}>
            <select
              id="moneda"
              name="moneda"
              required
              defaultValue={inicial?.moneda ?? "CRC"}
              className={claseControl}
            >
              <option value="CRC">{tf("monedas.CRC")}</option>
              <option value="USD">{tf("monedas.USD")}</option>
            </select>
          </Campo>
          <Campo requerido id="monto" etiqueta={t("monto")}>
            <input
              id="monto"
              name="monto"
              type="number"
              min={0.01}
              step="0.01"
              required
              defaultValue={inicial?.monto ?? ""}
              className={`${claseControl} tabular-nums`}
            />
          </Campo>
        </div>
      )}
    </>
  );
}
