"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { Campo } from "@/components/ui/Campo";
import { claseBotonPrimario, claseBotonSecundario, claseControl } from "@/components/ui/clases";
import { Formulario } from "@/components/ui/Formulario";
import { Mensaje } from "@/components/ui/Mensaje";
import type { CampoGuardado } from "@/features/procesos/esquema";
import { CampoNumero } from "./CampoNumero";
import { crearExpediente, type EstadoNuevo } from "./acciones";

interface Opcion {
  id: string;
  nombre: string;
}

export function FormularioExpediente({
  clientes,
  contrapartes,
  plantillas,
  miembros,
  usuarioId,
  hoy,
  clienteInicial,
}: {
  clientes: Opcion[];
  contrapartes: Opcion[];
  plantillas: (Opcion & { campos: CampoGuardado[]; honorarios: number | null })[];
  miembros: Opcion[];
  usuarioId: string;
  hoy: string;
  clienteInicial?: string;
}) {
  const t = useTranslations("expedientes.nuevo");
  const tComun = useTranslations("comun");
  const [estado, accion, pendiente] = useActionState<EstadoNuevo, FormData>(crearExpediente, {});
  const [plantillaId, setPlantillaId] = useState(plantillas[0]?.id ?? "");
  const plantilla = plantillas.find((p) => p.id === plantillaId);
  const error = (campo: string) =>
    estado.error === "validacion" && estado.campo === campo ? t("errorCampo") : undefined;

  if (clientes.length === 0 || plantillas.length === 0) {
    return (
      <div className="space-y-4">
        <p>{clientes.length === 0 ? t("faltanClientes") : t("faltanPlantillas")}</p>
        <Link
          href={clientes.length === 0 ? "/clientes/nuevo" : "/procesos/nueva"}
          className={claseBotonPrimario}
        >
          {clientes.length === 0 ? t("crearCliente") : t("crearPlantilla")}
        </Link>
      </div>
    );
  }

  return (
    <Formulario accion={accion} className="space-y-6">
      <CampoNumero
        id="numero"
        errorServidor={estado.error === "numeroUsado" ? tComun("errores.numeroUsado") : undefined}
      />
      <Campo
        requerido
        id="titulo"
        etiqueta={t("titulo")}
        ayuda={t("tituloAyuda")}
        error={error("titulo")}
      >
        <input id="titulo" name="titulo" required maxLength={300} className={claseControl} />
      </Campo>
      <div className="grid gap-6 sm:grid-cols-2">
        <Campo requerido id="cliente_id" etiqueta={t("cliente")} error={error("cliente_id")}>
          <select
            id="cliente_id"
            name="cliente_id"
            required
            defaultValue={clienteInicial ?? ""}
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
        <Campo id="contraparte_id" etiqueta={t("contraparte")}>
          <select id="contraparte_id" name="contraparte_id" className={claseControl}>
            <option value="">{t("sinContraparte")}</option>
            {contrapartes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo requerido id="plantilla_id" etiqueta={t("plantilla")} error={error("plantilla_id")}>
          <select
            id="plantilla_id"
            name="plantilla_id"
            required
            value={plantillaId}
            onChange={(e) => setPlantillaId(e.target.value)}
            className={claseControl}
          >
            {plantillas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo requerido id="responsable_id" etiqueta={t("responsable")}>
          <select
            id="responsable_id"
            name="responsable_id"
            required
            defaultValue={usuarioId}
            className={claseControl}
          >
            {miembros.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo id="numero_judicial" etiqueta={t("numeroJudicial")} ayuda={t("numeroJudicialAyuda")}>
          <input
            id="numero_judicial"
            name="numero_judicial"
            maxLength={40}
            className={`${claseControl} tabular-nums`}
          />
        </Campo>
        <Campo id="oficina" etiqueta={t("oficina")} ayuda={t("oficinaAyuda")}>
          <input id="oficina" name="oficina" maxLength={200} className={claseControl} />
        </Campo>
        <Campo requerido id="apertura" etiqueta={t("apertura")} ayuda={t("aperturaAyuda")}>
          <input
            id="apertura"
            name="apertura"
            type="date"
            required
            defaultValue={hoy}
            className={`${claseControl} tabular-nums`}
          />
        </Campo>
        <Campo id="honorarios_pactados" etiqueta={t("honorarios")}>
          <input
            key={plantillaId}
            id="honorarios_pactados"
            name="honorarios_pactados"
            type="number"
            min={0}
            step="0.01"
            defaultValue={plantilla?.honorarios ?? ""}
            className={`${claseControl} tabular-nums`}
          />
        </Campo>
      </div>

      {plantilla && plantilla.campos.length > 0 ? (
        <fieldset className="tarjeta space-y-6">
          <legend className="text-base font-semibold">{t("camposPlantilla")}</legend>
          {plantilla.campos.map((c) => (
            <Campo
              requerido={c.requerido}
              key={`${plantillaId}-${c.clave}`}
              id={`campo_${c.clave}`}
              etiqueta={c.etiqueta}
              error={error(`campo_${c.clave}`)}
            >
              {c.tipo === "lista" ? (
                <select
                  id={`campo_${c.clave}`}
                  name={`campo_${c.clave}`}
                  required={c.requerido}
                  className={claseControl}
                >
                  <option value="">{tComun("sinDatos")}</option>
                  {c.opciones.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={`campo_${c.clave}`}
                  name={`campo_${c.clave}`}
                  required={c.requerido}
                  type={c.tipo === "numero" ? "number" : c.tipo === "fecha" ? "date" : "text"}
                  className={claseControl}
                />
              )}
            </Campo>
          ))}
        </fieldset>
      ) : null}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pendiente} className={claseBotonPrimario}>
          {pendiente ? tComun("guardando") : t("crear")}
        </button>
        <Link href="/expedientes" className={claseBotonSecundario}>
          {tComun("cancelar")}
        </Link>
        {estado.error ? <Mensaje tipo="error" texto={tComun(`errores.${estado.error}`)} /> : null}
      </div>
    </Formulario>
  );
}
