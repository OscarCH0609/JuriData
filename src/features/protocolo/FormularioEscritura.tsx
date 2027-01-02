"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef } from "react";
import { Campo } from "@/components/ui/Campo";
import { claseBotonPrimario, claseControl } from "@/components/ui/clases";
import { Formulario } from "@/components/ui/Formulario";
import { Mensaje } from "@/components/ui/Mensaje";
import { asentarEscritura, type EstadoEscritura } from "./acciones";

export function FormularioEscritura({
  tomoId,
  siguienteNumero,
  folioSugerido,
  hoy,
  clientes,
  expedientes,
}: {
  tomoId: string;
  siguienteNumero: number;
  folioSugerido: number;
  hoy: string;
  clientes: { id: string; nombre: string }[];
  expedientes: { id: string; nombre: string }[];
}) {
  const t = useTranslations("protocolo.escritura");
  const tComun = useTranslations("comun");
  const tf = useTranslations("cobros.formulario");
  const formulario = useRef<HTMLFormElement>(null);
  const [estado, accion, pendiente] = useActionState<EstadoEscritura, FormData>(
    asentarEscritura,
    {},
  );

  useEffect(() => {
    if (estado.ok) formulario.current?.reset();
  }, [estado]);

  return (
    <Formulario ref={formulario} accion={accion} className="space-y-5">
      <input type="hidden" name="tomo_id" value={tomoId} />
      <p className="text-base font-semibold">{t("numero", { numero: siguienteNumero })}</p>
      <div className="grid gap-4 sm:grid-cols-4">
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
        <Campo id="hora" etiqueta={t("hora")}>
          <input id="hora" name="hora" type="time" className={`${claseControl} tabular-nums`} />
        </Campo>
        <Campo requerido id="folio_inicio" etiqueta={t("folioInicio")}>
          <input
            id="folio_inicio"
            name="folio_inicio"
            type="number"
            min={1}
            required
            defaultValue={folioSugerido}
            className={`${claseControl} tabular-nums`}
          />
        </Campo>
        <Campo requerido id="folio_fin" etiqueta={t("folioFin")}>
          <input
            id="folio_fin"
            name="folio_fin"
            type="number"
            min={1}
            required
            defaultValue={folioSugerido}
            className={`${claseControl} tabular-nums`}
          />
        </Campo>
      </div>
      <Campo requerido id="acto" etiqueta={t("acto")}>
        <input
          id="acto"
          name="acto"
          required
          maxLength={300}
          placeholder={t("actoEjemplo")}
          className={claseControl}
        />
      </Campo>
      <Campo requerido id="otorgantes" etiqueta={t("otorgantes")} ayuda={t("otorgantesAyuda")}>
        <textarea
          id="otorgantes"
          name="otorgantes"
          required
          rows={2}
          maxLength={2000}
          className={claseControl}
        />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="cliente_id" etiqueta={t("cliente")}>
          <select id="cliente_id" name="cliente_id" defaultValue="" className={claseControl}>
            <option value="">{t("sinCliente")}</option>
            {clientes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo id="expediente_id" etiqueta={t("expediente")}>
          <select id="expediente_id" name="expediente_id" defaultValue="" className={claseControl}>
            <option value="">{t("sinExpediente")}</option>
            {expedientes.map((x) => (
              <option key={x.id} value={x.id}>
                {x.nombre}
              </option>
            ))}
          </select>
        </Campo>
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <Campo requerido id="moneda" etiqueta={tf("moneda")}>
          <select id="moneda" name="moneda" required defaultValue="CRC" className={claseControl}>
            <option value="CRC">{tf("monedas.CRC")}</option>
            <option value="USD">{tf("monedas.USD")}</option>
          </select>
        </Campo>
        <Campo id="cuantia" etiqueta={t("cuantia")}>
          <input
            id="cuantia"
            name="cuantia"
            type="number"
            min={0}
            step="0.01"
            className={`${claseControl} tabular-nums`}
          />
        </Campo>
        <Campo id="honorarios" etiqueta={t("honorarios")}>
          <input
            id="honorarios"
            name="honorarios"
            type="number"
            min={0}
            step="0.01"
            className={`${claseControl} tabular-nums`}
          />
        </Campo>
        <Campo id="timbres" etiqueta={t("timbres")}>
          <input
            id="timbres"
            name="timbres"
            type="number"
            min={0}
            step="0.01"
            className={`${claseControl} tabular-nums`}
          />
        </Campo>
      </div>
      <Campo id="notas" etiqueta={t("notas")}>
        <input id="notas" name="notas" maxLength={2000} className={claseControl} />
      </Campo>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pendiente} className={claseBotonPrimario}>
          {pendiente ? tComun("guardando") : t("asentar")}
        </button>
        {estado.ok ? <Mensaje tipo="exito" texto={t("asentada")} /> : null}
        {estado.regla ? <Mensaje tipo="error" texto={t(`reglas.${estado.regla}`)} /> : null}
        {estado.error && !estado.regla ? (
          <Mensaje tipo="error" texto={tComun(`errores.${estado.error}`)} />
        ) : null}
      </div>
    </Formulario>
  );
}
