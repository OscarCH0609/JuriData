"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { Campo } from "@/components/ui/Campo";
import { claseBotonPrimario, claseBotonSecundario, claseControl } from "@/components/ui/clases";
import { Formulario } from "@/components/ui/Formulario";
import { Mensaje } from "@/components/ui/Mensaje";
import type { EstadoFormulario } from "@/features/configuracion/acciones";
import { guardarEvento } from "./acciones";

export interface ValoresEvento {
  id?: string;
  titulo: string;
  tipo: string;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
  todo_el_dia: boolean;
  expediente_id: string;
  lugar: string;
  notas: string;
}

export function FormularioEvento({
  inicial,
  expedientes,
}: {
  inicial: ValoresEvento;
  expedientes: { id: string; nombre: string }[];
}) {
  const t = useTranslations("agenda.formulario");
  const tTipos = useTranslations("agenda.tipos");
  const tComun = useTranslations("comun");
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(guardarEvento, {});
  const [todoElDia, setTodoElDia] = useState(inicial.todo_el_dia);

  return (
    <Formulario accion={accion} className="space-y-6">
      {inicial.id ? <input type="hidden" name="id" value={inicial.id} /> : null}
      <Campo requerido id="titulo" etiqueta={t("titulo")}>
        <input
          id="titulo"
          name="titulo"
          required
          maxLength={200}
          defaultValue={inicial.titulo}
          className={claseControl}
        />
      </Campo>
      <div className="grid gap-6 sm:grid-cols-2">
        <Campo requerido id="tipo" etiqueta={t("tipo")}>
          <select
            id="tipo"
            name="tipo"
            required
            defaultValue={inicial.tipo}
            className={claseControl}
          >
            {(["audiencia", "vencimiento", "cita", "firma", "otro"] as const).map((tipo) => (
              <option key={tipo} value={tipo}>
                {tTipos(tipo)}
              </option>
            ))}
          </select>
        </Campo>
        <Campo requerido id="fecha" etiqueta={t("fecha")}>
          <input
            id="fecha"
            name="fecha"
            type="date"
            required
            defaultValue={inicial.fecha}
            className={`${claseControl} tabular-nums`}
          />
        </Campo>
      </div>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          name="todo_el_dia"
          checked={todoElDia}
          onChange={(e) => setTodoElDia(e.target.checked)}
          className="size-4"
        />
        {t("todoElDia")}
      </label>
      {todoElDia ? null : (
        <div className="grid gap-6 sm:grid-cols-2">
          <Campo requerido id="hora_inicio" etiqueta={t("horaInicio")}>
            <input
              id="hora_inicio"
              name="hora_inicio"
              type="time"
              required
              defaultValue={inicial.hora_inicio}
              className={`${claseControl} tabular-nums`}
            />
          </Campo>
          <Campo id="hora_fin" etiqueta={t("horaFin")}>
            <input
              id="hora_fin"
              name="hora_fin"
              type="time"
              defaultValue={inicial.hora_fin}
              className={`${claseControl} tabular-nums`}
            />
          </Campo>
        </div>
      )}
      {todoElDia ? (
        <>
          <input type="hidden" name="hora_inicio" value="" />
          <input type="hidden" name="hora_fin" value="" />
        </>
      ) : null}
      <Campo id="expediente_id" etiqueta={t("expediente")}>
        <select
          id="expediente_id"
          name="expediente_id"
          defaultValue={inicial.expediente_id}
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
      <Campo id="lugar" etiqueta={t("lugar")}>
        <input
          id="lugar"
          name="lugar"
          maxLength={300}
          defaultValue={inicial.lugar}
          className={claseControl}
        />
      </Campo>
      <Campo id="notas" etiqueta={t("notas")}>
        <textarea
          id="notas"
          name="notas"
          rows={3}
          maxLength={5000}
          defaultValue={inicial.notas}
          className={claseControl}
        />
      </Campo>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pendiente} className={claseBotonPrimario}>
          {pendiente ? tComun("guardando") : t("guardar")}
        </button>
        <Link href="/agenda" className={claseBotonSecundario}>
          {tComun("cancelar")}
        </Link>
        {estado.error ? <Mensaje tipo="error" texto={tComun(`errores.${estado.error}`)} /> : null}
      </div>
    </Formulario>
  );
}
