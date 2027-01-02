"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { Campo } from "@/components/ui/Campo";
import {
  claseBotonPeligro,
  claseBotonPrimario,
  claseBotonSecundario,
  claseControl,
} from "@/components/ui/clases";
import { NotaObligatorios } from "@/components/ui/Formulario";
import { Mensaje } from "@/components/ui/Mensaje";
import { guardarPlantilla } from "./acciones";
import { esquemaPlantilla, type DatosPlantilla, type EntradaPlantilla } from "./esquema";

const claseMini = "border-regla rounded-control border px-2 py-1 text-sm disabled:opacity-40";

/**
 * Editor de plantillas: etapas ordenables (con botones, accesibles por teclado),
 * tareas una por línea, plazos y campos personalizados.
 */
export function EditorPlantilla({
  inicial,
  familiaId,
  areas,
}: {
  inicial: EntradaPlantilla;
  familiaId?: string;
  areas: { id: string; nombre: string }[];
}) {
  const t = useTranslations("procesos.editor");
  const tComun = useTranslations("comun");
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<EntradaPlantilla, unknown, DatosPlantilla>({
    resolver: zodResolver(esquemaPlantilla),
    defaultValues: inicial,
  });
  const etapas = useFieldArray({ control, name: "etapas" });
  const campos = useFieldArray({ control, name: "campos" });
  const camposActuales = useWatch({ control, name: "campos" });

  const enviar = handleSubmit((datos) => {
    setError(false);
    iniciar(async () => {
      const r = await guardarPlantilla(datos, familiaId);
      if (r.ok) {
        router.push(`/procesos/${r.id}`);
        router.refresh();
      } else setError(true);
    });
  });

  return (
    <form onSubmit={enviar} className="group/form space-y-10" noValidate>
      <NotaObligatorios />
      <fieldset className="space-y-6">
        <legend className="text-lg font-semibold">{t("datos")}</legend>
        <Campo
          requerido
          id="nombre"
          etiqueta={t("nombre")}
          error={errors.nombre ? t("errorNombre") : undefined}
        >
          <input
            id="nombre"
            required
            aria-invalid={Boolean(errors.nombre)}
            {...register("nombre")}
            className={claseControl}
          />
        </Campo>
        <Campo id="descripcion" etiqueta={t("descripcion")}>
          <textarea
            id="descripcion"
            rows={2}
            {...register("descripcion")}
            className={claseControl}
          />
        </Campo>
        <div className="grid gap-6 sm:grid-cols-2">
          <Campo id="area_id" etiqueta={t("area")}>
            <select id="area_id" {...register("area_id")} className={claseControl}>
              <option value="">{t("sinArea")}</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="honorarios_sugeridos" etiqueta={t("honorarios")} ayuda={t("honorariosAyuda")}>
            <input
              id="honorarios_sugeridos"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              {...register("honorarios_sugeridos")}
              className={`${claseControl} tabular-nums`}
            />
          </Campo>
        </div>
      </fieldset>

      <fieldset className="tarjeta">
        <legend className="text-lg font-semibold">{t("etapas")}</legend>
        <p className="text-tenue mt-1">{t("etapasAyuda")}</p>
        {errors.etapas?.root || errors.etapas?.message ? (
          <p className="text-peligro mt-2 text-sm" role="alert">
            {t("errorEtapas")}
          </p>
        ) : null}
        <ol className="mt-6 space-y-8">
          {etapas.fields.map((campo, i) => (
            <li key={campo.id} className="grid grid-cols-[3.5rem_1fr] gap-4">
              <p
                className="text-tenue pt-7 text-base font-semibold tabular-nums"
                aria-hidden="true"
              >
                {t("folio", { numero: i + 1 })}
              </p>
              <div className="border-regla space-y-4 border-l pl-6">
                <Campo
                  requerido
                  id={`etapa-${i}-nombre`}
                  etiqueta={t("etapaNombre", { numero: i + 1 })}
                  error={errors.etapas?.[i]?.nombre ? t("errorNombreEtapa") : undefined}
                >
                  <input
                    id={`etapa-${i}-nombre`}
                    required
                    aria-invalid={Boolean(errors.etapas?.[i]?.nombre)}
                    {...register(`etapas.${i}.nombre`)}
                    className={claseControl}
                  />
                </Campo>
                <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
                  <Campo id={`etapa-${i}-plazo`} etiqueta={t("plazo")}>
                    <input
                      id={`etapa-${i}-plazo`}
                      type="number"
                      min={0}
                      inputMode="numeric"
                      {...register(`etapas.${i}.plazo_dias`)}
                      className={`${claseControl} tabular-nums`}
                    />
                  </Campo>
                  <fieldset className="pt-6">
                    <legend className="sr-only">{t("tipoDias")}</legend>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        {...register(`etapas.${i}.dias_habiles`)}
                        className="size-4"
                      />
                      {t("diasHabiles")}
                    </label>
                  </fieldset>
                </div>
                <Campo id={`etapa-${i}-tareas`} etiqueta={t("tareas")} ayuda={t("tareasAyuda")}>
                  <textarea
                    id={`etapa-${i}-tareas`}
                    rows={3}
                    {...register(`etapas.${i}.tareas`)}
                    className={claseControl}
                  />
                </Campo>
                <Campo id={`etapa-${i}-descripcion`} etiqueta={t("nota")}>
                  <input
                    id={`etapa-${i}-descripcion`}
                    {...register(`etapas.${i}.descripcion`)}
                    className={claseControl}
                  />
                </Campo>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={claseMini}
                    disabled={i === 0}
                    onClick={() => etapas.move(i, i - 1)}
                  >
                    {t("subir")}
                  </button>
                  <button
                    type="button"
                    className={claseMini}
                    disabled={i === etapas.fields.length - 1}
                    onClick={() => etapas.move(i, i + 1)}
                  >
                    {t("bajar")}
                  </button>
                  <button
                    type="button"
                    className={claseBotonPeligro}
                    disabled={etapas.fields.length === 1}
                    onClick={() => etapas.remove(i)}
                  >
                    {t("quitarEtapa")}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ol>
        <button
          type="button"
          className={`${claseBotonSecundario} mt-6`}
          onClick={() =>
            etapas.append({
              nombre: "",
              descripcion: "",
              plazo_dias: "",
              dias_habiles: true,
              tareas: "",
            })
          }
        >
          {t("agregarEtapa")}
        </button>
      </fieldset>

      <fieldset className="tarjeta">
        <legend className="text-lg font-semibold">{t("campos")}</legend>
        <p className="text-tenue mt-1">{t("camposAyuda")}</p>
        <ul className="divide-regla mt-4 divide-y">
          {campos.fields.map((campo, i) => (
            <li key={campo.id} className="grid gap-4 py-4 sm:grid-cols-[1fr_10rem]">
              <Campo
                requerido
                id={`campo-${i}-etiqueta`}
                etiqueta={t("campoEtiqueta")}
                error={errors.campos?.[i]?.etiqueta ? tComun("obligatorios.falta") : undefined}
              >
                <input
                  id={`campo-${i}-etiqueta`}
                  required
                  aria-invalid={Boolean(errors.campos?.[i]?.etiqueta)}
                  {...register(`campos.${i}.etiqueta`)}
                  className={claseControl}
                />
              </Campo>
              <Campo id={`campo-${i}-tipo`} etiqueta={t("campoTipo")}>
                <select
                  id={`campo-${i}-tipo`}
                  {...register(`campos.${i}.tipo`)}
                  className={claseControl}
                >
                  {(["texto", "numero", "fecha", "lista"] as const).map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {t(`tiposCampo.${tipo}`)}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo
                requerido={camposActuales?.[i]?.tipo === "lista"}
                error={errors.campos?.[i]?.opciones ? t("errorOpciones") : undefined}
                id={`campo-${i}-opciones`}
                etiqueta={t("campoOpciones")}
                ayuda={t("campoOpcionesAyuda")}
              >
                <textarea
                  id={`campo-${i}-opciones`}
                  required={camposActuales?.[i]?.tipo === "lista"}
                  aria-invalid={Boolean(errors.campos?.[i]?.opciones)}
                  rows={2}
                  {...register(`campos.${i}.opciones`)}
                  className={claseControl}
                />
              </Campo>
              <div className="flex flex-col justify-end gap-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    {...register(`campos.${i}.requerido`)}
                    className="size-4"
                  />
                  {t("campoRequerido")}
                </label>
                <button
                  type="button"
                  className={claseBotonPeligro}
                  onClick={() => campos.remove(i)}
                >
                  {t("quitarCampo")}
                </button>
              </div>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className={`${claseBotonSecundario} mt-4`}
          onClick={() =>
            campos.append({ etiqueta: "", tipo: "texto", opciones: "", requerido: false })
          }
        >
          {t("agregarCampo")}
        </button>
      </fieldset>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pendiente} className={claseBotonPrimario}>
          {pendiente ? tComun("guardando") : t("guardar")}
        </button>
        <Link href="/procesos" className={claseBotonSecundario}>
          {tComun("cancelar")}
        </Link>
        {familiaId ? <p className="text-tenue text-sm">{t("avisoVersion")}</p> : null}
        {error ? <Mensaje tipo="error" texto={tComun("errores.servidor")} /> : null}
        {Object.keys(errors).length > 0 ? (
          <Mensaje tipo="error" texto={tComun("obligatorios.resumen")} />
        ) : null}
      </div>
    </form>
  );
}
