"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Campo } from "@/components/ui/Campo";
import {
  claseBotonPrimario,
  claseBotonSecundario,
  claseControl,
  claseEnlace,
} from "@/components/ui/clases";
import { NotaObligatorios } from "@/components/ui/Formulario";
import { Mensaje } from "@/components/ui/Mensaje";
import {
  admiteConsulta,
  deducirTipo,
  esIdentificacionValida,
  limpiarIdentificacion,
  TIPOS_IDENTIFICACION,
  type TipoIdentificacion,
} from "@/lib/identificacion";
import { ESTADOS_CIVILES } from "@/lib/estadoCivil";
import { CANTONES_POR_PROVINCIA, PROVINCIAS } from "@/lib/territorio";
import { guardarPersona, revisarConflictos, type Conflicto } from "./acciones";
import { esObligatorio, esquemaFicha, type DatosPersona, type EntradaPersona } from "./esquema";
import { subirFoto, type TipoFoto } from "./fotos";

type EstadoConsulta = "inactiva" | "buscando" | "encontrada" | "sin-resultado";

/** Fotos que se pueden adjuntar desde el registro; el resto, en la ficha. */
const FOTOS_AL_CREAR = ["frente", "dorso"] as const;

export function FormularioPersona({
  inicial,
  id,
  despachoId,
}: {
  inicial: EntradaPersona;
  id?: string;
  despachoId: string;
}) {
  const t = useTranslations("clientes.formulario");
  const tComun = useTranslations("comun");
  const tFotos = useTranslations("clientes.fotos");
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [resultadoConflictos, setResultadoConflictos] = useState<{
    clave: string;
    lista: Conflicto[];
  }>({
    clave: "",
    lista: [],
  });
  const [errorServidor, setErrorServidor] = useState(false);
  const [resultadoConsulta, setResultadoConsulta] = useState<{
    numero: string;
    estado: EstadoConsulta;
  }>({
    numero: "",
    estado: "inactiva",
  });
  const [fotos, setFotos] = useState<Partial<Record<TipoFoto, File>>>({});
  const nombreAutocompletado = useRef<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<EntradaPersona, unknown, DatosPersona>({
    resolver: zodResolver(esquemaFicha),
    defaultValues: inicial,
  });

  const identificacion = useWatch({ control, name: "identificacion" }) ?? "";
  const tipoIdentificacion = useWatch({ control, name: "tipo_identificacion" });
  const provincia = useWatch({ control, name: "provincia" }) ?? "";
  const nombre = useWatch({ control, name: "nombre" }) ?? "";
  const relacion = useWatch({ control, name: "relacion" });
  const tipo = useWatch({ control, name: "tipo" });
  const exige = (campo: Parameters<typeof esObligatorio>[0]) =>
    esObligatorio(campo, { relacion, tipo });

  // Estado derivado: qué número se puede consultar ahora mismo.
  const limpio = limpiarIdentificacion(identificacion);
  const deducido = deducirTipo(limpio);
  const tipoEfectivo = (deducido ?? tipoIdentificacion) as TipoIdentificacion | null;
  const consultable = Boolean(
    tipoEfectivo && admiteConsulta(tipoEfectivo) && esIdentificacionValida(tipoEfectivo, limpio),
  );
  const consulta: EstadoConsulta = !consultable
    ? "inactiva"
    : resultadoConsulta.numero === limpio
      ? resultadoConsulta.estado
      : "buscando";

  // Al escribir un número completo: se deduce el tipo y se consulta el nombre.
  useEffect(() => {
    if (deducido && deducido !== getValues("tipo_identificacion")) {
      setValue("tipo_identificacion", deducido);
    }
    if (!consultable) return;

    const control = new AbortController();
    const temporizador = setTimeout(async () => {
      try {
        const r = await fetch(`/api/identidad?numero=${limpio}`, { signal: control.signal });
        if (!r.ok) {
          setResultadoConsulta({ numero: limpio, estado: "sin-resultado" });
          return;
        }
        const datos = (await r.json()) as { nombre: string; tipo: "fisica" | "juridica" };
        const actual = getValues("nombre");
        // Solo se reemplaza el nombre si está vacío o si lo habíamos puesto nosotros.
        if (!actual || actual === nombreAutocompletado.current) {
          setValue("nombre", datos.nombre, { shouldValidate: true });
          nombreAutocompletado.current = datos.nombre;
        }
        setValue("tipo", datos.tipo);
        setResultadoConsulta({ numero: limpio, estado: "encontrada" });
      } catch {
        if (!control.signal.aborted)
          setResultadoConsulta({ numero: limpio, estado: "sin-resultado" });
      }
    }, 350);

    return () => {
      clearTimeout(temporizador);
      control.abort();
    };
  }, [limpio, deducido, consultable, getValues, setValue]);

  // Aviso temprano de conflictos de interés.
  const claveConflictos = `${nombre.trim()}|${limpio}`;
  const buscarConflictos = nombre.trim().length >= 5 || limpio.length >= 5;
  const conflictos =
    buscarConflictos && resultadoConflictos.clave === claveConflictos
      ? resultadoConflictos.lista
      : [];
  useEffect(() => {
    if (!buscarConflictos) return;
    const temporizador = setTimeout(async () => {
      const lista = await revisarConflictos({ nombre, identificacion, excluir: id });
      setResultadoConflictos({ clave: claveConflictos, lista });
    }, 600);
    return () => clearTimeout(temporizador);
  }, [buscarConflictos, claveConflictos, nombre, identificacion, id]);

  const enviar = (confirmar: boolean) =>
    handleSubmit((datos) => {
      setErrorServidor(false);
      iniciar(async () => {
        const r = await guardarPersona(datos, { id, confirmarConflictos: confirmar });
        if (r.ok) {
          // La persona ya quedó guardada: si una foto falla, se avisa en su ficha.
          const resultados = await Promise.all(
            FOTOS_AL_CREAR.map((tipoFoto) => {
              const archivo = fotos[tipoFoto];
              return archivo
                ? subirFoto(archivo, { despachoId, personaId: r.id, tipo: tipoFoto })
                : null;
            }),
          );
          const fallo = resultados.some(Boolean);
          router.push(`/clientes/${r.id}${fallo ? "?error=fotos" : ""}`);
          router.refresh();
        } else if (r.error === "conflicto") {
          setResultadoConflictos({
            clave: `${datos.nombre}|${limpiarIdentificacion(datos.identificacion ?? "")}`,
            lista: r.conflictos,
          });
        } else {
          setErrorServidor(true);
        }
      });
    });

  const errorDe = (campo: keyof EntradaPersona) =>
    !errors[campo]
      ? undefined
      : errors[campo].message === "falta"
        ? tComun("obligatorios.falta")
        : t(`errores.${campo}`);

  return (
    <form onSubmit={enviar(false)} className="group/form space-y-8" noValidate>
      <NotaObligatorios />
      <fieldset className="space-y-6">
        <legend className="text-lg font-semibold">{t("identificacion")}</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <Campo requerido id="relacion" etiqueta={t("relacion")}>
            <select id="relacion" required {...register("relacion")} className={claseControl}>
              <option value="cliente">{t("relaciones.cliente")}</option>
              <option value="contraparte">{t("relaciones.contraparte")}</option>
            </select>
          </Campo>
          <Campo requerido id="tipo" etiqueta={t("tipo")}>
            <select id="tipo" required {...register("tipo")} className={claseControl}>
              <option value="fisica">{t("tipos.fisica")}</option>
              <option value="juridica">{t("tipos.juridica")}</option>
            </select>
          </Campo>
          <Campo
            requerido={exige("tipo_identificacion")}
            id="tipo_identificacion"
            etiqueta={t("tipoIdentificacion")}
            error={errorDe("tipo_identificacion")}
          >
            <select
              id="tipo_identificacion"
              required={exige("tipo_identificacion")}
              aria-invalid={Boolean(errors.tipo_identificacion)}
              {...register("tipo_identificacion", { setValueAs: (v) => (v === "" ? null : v) })}
              className={claseControl}
            >
              <option value="">{t("sinIdentificacion")}</option>
              {TIPOS_IDENTIFICACION.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {t(`tiposIdentificacion.${tipo}`)}
                </option>
              ))}
            </select>
          </Campo>
          <Campo
            requerido={exige("identificacion")}
            id="identificacion"
            etiqueta={t("numero")}
            ayuda={t(`consulta.${consulta}`)}
            error={errorDe("identificacion")}
          >
            <input
              id="identificacion"
              required={exige("identificacion")}
              inputMode="numeric"
              autoComplete="off"
              aria-invalid={Boolean(errors.identificacion)}
              aria-describedby="identificacion-ayuda"
              {...register("identificacion")}
              className={`${claseControl} tabular-nums`}
            />
          </Campo>
        </div>
        <Campo requerido id="nombre" etiqueta={t("nombre")} error={errorDe("nombre")}>
          <input
            id="nombre"
            required
            aria-invalid={Boolean(errors.nombre)}
            {...register("nombre")}
            className={claseControl}
          />
        </Campo>
        {tipo === "fisica" ? (
          <Campo
            requerido={exige("estado_civil")}
            id="estado_civil"
            etiqueta={t("estadoCivil")}
            error={errorDe("estado_civil")}
          >
            <select
              id="estado_civil"
              required={exige("estado_civil")}
              aria-invalid={Boolean(errors.estado_civil)}
              {...register("estado_civil")}
              className={claseControl}
            >
              <option value="">{t("sinEstadoCivil")}</option>
              {ESTADOS_CIVILES.map((e) => (
                <option key={e} value={e}>
                  {t(`estadosCiviles.${e}`)}
                </option>
              ))}
            </select>
          </Campo>
        ) : null}

        {conflictos.length > 0 ? (
          <div role="alert" className="border-alerta border-l-2 pl-4">
            <p className="text-alerta font-semibold">{t("conflictos.titulo")}</p>
            <ul className="mt-2 space-y-1 text-sm">
              {conflictos.map((c) => (
                <li key={c.id}>
                  <Link href={`/clientes/${c.id}`} className={claseEnlace}>
                    {c.nombre}
                  </Link>
                  <span className="text-tenue">
                    {t("conflictos.detalle", {
                      relacion: t(`relaciones.${c.relacion}`),
                      identificacion: c.identificacion ?? tComun("sinDatos"),
                    })}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </fieldset>

      <fieldset className="tarjeta space-y-6">
        <legend className="text-lg font-semibold">{t("contacto")}</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <Campo
            requerido={exige("telefono")}
            id="telefono"
            etiqueta={t("telefono")}
            error={errorDe("telefono")}
          >
            <input
              id="telefono"
              type="tel"
              required={exige("telefono")}
              aria-invalid={Boolean(errors.telefono)}
              {...register("telefono")}
              className={claseControl}
            />
          </Campo>
          <Campo id="correo" etiqueta={t("correo")} error={errorDe("correo")}>
            <input
              id="correo"
              type="email"
              aria-invalid={Boolean(errors.correo)}
              {...register("correo")}
              className={claseControl}
            />
          </Campo>
          <Campo id="provincia" etiqueta={t("provincia")}>
            <select
              id="provincia"
              {...register("provincia", {
                onChange: () => setValue("canton", ""),
              })}
              className={claseControl}
            >
              <option value="">{tComun("sinDatos")}</option>
              {PROVINCIAS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="canton" etiqueta={t("canton")}>
            <select
              id="canton"
              {...register("canton")}
              className={claseControl}
              disabled={!provincia}
            >
              <option value="">{tComun("sinDatos")}</option>
              {(CANTONES_POR_PROVINCIA[provincia] ?? []).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="distrito" etiqueta={t("distrito")}>
            <input id="distrito" {...register("distrito")} className={claseControl} />
          </Campo>
          <Campo id="ocupacion" etiqueta={t("ocupacion")}>
            <input id="ocupacion" {...register("ocupacion")} className={claseControl} />
          </Campo>
          <Campo id="idioma" etiqueta={t("idioma")} ayuda={t("idiomaAyuda")}>
            <select id="idioma" {...register("idioma")} className={claseControl}>
              <option value="es">{t("idiomas.es")}</option>
              <option value="en">{t("idiomas.en")}</option>
            </select>
          </Campo>
        </div>
        <Campo id="direccion" etiqueta={t("direccion")}>
          <textarea id="direccion" rows={2} {...register("direccion")} className={claseControl} />
        </Campo>
        <Campo id="notas" etiqueta={t("notas")} ayuda={t("notasAyuda")}>
          <textarea id="notas" rows={4} {...register("notas")} className={claseControl} />
        </Campo>
      </fieldset>

      {id ? null : (
        <fieldset className="tarjeta space-y-6">
          <legend className="text-lg font-semibold">{tFotos("titulo")}</legend>
          <p className="text-tenue text-sm">{tFotos("opcional")}</p>
          <div className="grid gap-6 sm:grid-cols-2">
            {FOTOS_AL_CREAR.map((tipoFoto) => (
              <Campo key={tipoFoto} id={`foto-${tipoFoto}`} etiqueta={tFotos(`tipos.${tipoFoto}`)}>
                <input
                  id={`foto-${tipoFoto}`}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const archivo = e.target.files?.[0];
                    setFotos((previas) => ({ ...previas, [tipoFoto]: archivo }));
                  }}
                  className={claseControl}
                />
              </Campo>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex flex-wrap items-center gap-4">
        {conflictos.length > 0 ? (
          <button
            type="button"
            onClick={enviar(true)}
            disabled={pendiente}
            className={claseBotonPrimario}
          >
            {t("guardarDeTodasFormas")}
          </button>
        ) : (
          <button type="submit" disabled={pendiente} className={claseBotonPrimario}>
            {pendiente ? tComun("guardando") : t("guardar")}
          </button>
        )}
        <Link href={id ? `/clientes/${id}` : "/clientes"} className={claseBotonSecundario}>
          {tComun("cancelar")}
        </Link>
        {Object.keys(errors).length > 0 ? (
          <Mensaje tipo="error" texto={tComun("obligatorios.resumen")} />
        ) : null}
        {errorServidor ? <Mensaje tipo="error" texto={tComun("errores.servidor")} /> : null}
      </div>
    </form>
  );
}
