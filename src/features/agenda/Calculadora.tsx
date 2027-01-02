"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useActionState } from "react";
import { Campo } from "@/components/ui/Campo";
import { claseBotonPrimario, claseControl } from "@/components/ui/clases";
import { Formulario } from "@/components/ui/Formulario";
import { Mensaje } from "@/components/ui/Mensaje";
import { calcularPlazo } from "./acciones";

export function Calculadora({ hoy }: { hoy: string }) {
  const t = useTranslations("agenda.calculadoraPagina");
  const formato = useFormatter();
  const [estado, accion, pendiente] = useActionState(calcularPlazo, {});

  return (
    <Formulario accion={accion} className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-3">
        <Campo requerido id="desde" etiqueta={t("desde")} ayuda={t("desdeAyuda")}>
          <input
            id="desde"
            name="desde"
            type="date"
            required
            defaultValue={hoy}
            className={`${claseControl} tabular-nums`}
          />
        </Campo>
        <Campo requerido id="dias" etiqueta={t("dias")}>
          <input
            id="dias"
            name="dias"
            type="number"
            min={0}
            max={3650}
            required
            defaultValue={3}
            className={`${claseControl} tabular-nums`}
          />
        </Campo>
        <Campo requerido id="tipo" etiqueta={t("tipo")}>
          <select id="tipo" name="tipo" required defaultValue="habiles" className={claseControl}>
            <option value="habiles">{t("habiles")}</option>
            <option value="naturales">{t("naturales")}</option>
          </select>
        </Campo>
      </div>
      <button type="submit" disabled={pendiente} className={claseBotonPrimario}>
        {t("calcular")}
      </button>
      {estado.resultado ? (
        <div className="tarjeta" role="status">
          <p className="text-tenue">{t("vence")}</p>
          <p className="text-3xl font-semibold tabular-nums first-letter:uppercase">
            {formato.dateTime(new Date(`${estado.resultado}T12:00:00Z`), {
              dateStyle: "full",
              timeZone: "UTC",
            })}
          </p>
        </div>
      ) : null}
      {estado.error ? <Mensaje tipo="error" texto={t("error")} /> : null}
    </Formulario>
  );
}
