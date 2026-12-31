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
import { Mensaje } from "@/components/ui/Mensaje";
import {
  admiteConsulta,
  deducirTipo,
  esIdentificacionValida,
  limpiarIdentificacion,
  TIPOS_IDENTIFICACION,
  type TipoIdentificacion,
} from "@/lib/identificacion";
import { CANTONES_POR_PROVINCIA, PROVINCIAS } from "@/lib/territorio";
import { guardarPersona, revisarConflictos, type Conflicto } from "./acciones";
import { esquemaPersona, type DatosPersona, type EntradaPersona } from "./esquema";

type EstadoConsulta = "inactiva" | "buscando" | "encontrada" | "sin-resultado";

export function FormularioPersona({ inicial, id }: { inicial: EntradaPersona; id?: string }) {
  const t = useTranslations("clientes.formulario");
  const tComun = useTranslations("comun");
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
  const nombreAutocompletado = useRef<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<EntradaPersona, unknown, DatosPersona>({
    resolver: zodResolver(esquemaPersona),
    defaultValues: inicial,
  });

  const identificacion = useWatch({ control, name: "identificacion" }) ?? "";
  const tipoIdentificacion = useWatch({ control, name: "tipo_identificacion" });
  const provincia = useWatch({ control, name: "provincia" }) ?? "";
  const nombre = useWatch({ control, name: "nombre" }) ?? "";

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
          router.push(`/clientes/${r.id}`);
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
    errors[campo] ? t(`errores.${campo}`) : undefined;

  return (
    <form onSubmit={enviar(false)} className="space-y-8" noValidate>
      <fieldset className="space-y-6">
        <legend className="font-serif text-2xl font-medium">{t("identificacion")}</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <Campo id="relacion" etiqueta={t("relacion")}>
            <select id="relacion" {...register("relacion")} className={claseControl}>
              <option value="cliente">{t("relaciones.cliente")}</option>
              <option value="contraparte">{t("relaciones.contraparte")}</option>
            </select>
          </Campo>
          <Campo id="tipo" etiqueta={t("tipo")}>
            <select id="tipo" {...register("tipo")} className={claseControl}>
              <option value="fisica">{t("tipos.fisica")}</option>
              <option value="juridica">{t("tipos.juridica")}</option>
            </select>
          </Campo>
          <Campo id="tipo_identificacion" etiqueta={t("tipoIdentificacion")}>
            <select
              id="tipo_identificacion"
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
            id="identificacion"
            etiqueta={t("numero")}
            ayuda={t(`consulta.${consulta}`)}
            error={errorDe("identificacion")}
          >
            <input
              id="identificacion"
              inputMode="numeric"
              autoComplete="off"
              aria-invalid={Boolean(errors.identificacion)}
              aria-describedby="identificacion-ayuda"
              {...register("identificacion")}
              className={`${claseControl} tabular-nums`}
            />
          </Campo>
        </div>
        <Campo id="nombre" etiqueta={t("nombre")} error={errorDe("nombre")}>
          <input
            id="nombre"
            aria-invalid={Boolean(errors.nombre)}
            {...register("nombre")}
            className={claseControl}
          />
        </Campo>

        {conflictos.length > 0 ? (
          <div role="alert" className="border-alerta border-l-2 pl-4">
            <p className="text-alerta font-semibold">{t("conflictos.titulo")}</p>
            <ul className="mt-2 space-y-1 text-sm">
              {conflictos.map((c) => (
                <li key={c.id}>
                  <Link href={`/clientes/${c.id}`} className={claseEnlace}>
                    {c.nombre}
                  </Link>
                  <span className="text-sepia">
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

      <fieldset className="border-regla space-y-6 border-t pt-8">
        <legend className="font-serif text-2xl font-medium">{t("contacto")}</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <Campo id="telefono" etiqueta={t("telefono")}>
            <input id="telefono" type="tel" {...register("telefono")} className={claseControl} />
          </Campo>
          <Campo id="correo" etiqueta={t("correo")} error={errorDe("correo")}>
            <input id="correo" type="email" {...register("correo")} className={claseControl} />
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
        {errorServidor ? <Mensaje tipo="error" texto={tComun("errores.servidor")} /> : null}
      </div>
    </form>
  );
}
