"use client";

import { useTranslations } from "next-intl";
import {
  createContext,
  startTransition,
  useContext,
  useState,
  type FormEvent,
  type ReactNode,
  type Ref,
} from "react";
import { Mensaje } from "./Mensaje";

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const ErroresDelFormulario = createContext<Record<string, string>>({});

/** Mensaje en rojo que le corresponde a un campo después de intentar guardar. */
export function useErrorDeCampo(id: string) {
  return useContext(ErroresDelFormulario)[id];
}

/**
 * Explica qué significa el asterisco. Solo se ve si el formulario tiene algún
 * campo obligatorio; el `<form>` debe llevar la clase `group/form`.
 */
export function NotaObligatorios() {
  const t = useTranslations("comun.obligatorios");
  return (
    <p className="text-tenue hidden text-sm group-has-[:required]/form:block">
      {t.rich("nota", { marca: (texto) => <span className="text-peligro">{texto}</span> })}
    </p>
  );
}

const claveDe = (control: Control) => control.id || control.name;

/** Un texto obligatorio con solo espacios también cuenta como vacío. */
const estaVacio = (control: Control) =>
  control.required && control.type !== "password" && control.value.trim() === "";

const esValido = (control: Control) =>
  !control.willValidate || (control.validity.valid && !estaVacio(control));

const controlesDe = (formulario: HTMLFormElement) =>
  [...formulario.elements].filter((e): e is Control =>
    ["INPUT", "SELECT", "TEXTAREA"].includes(e.tagName),
  );

/**
 * Formulario con la misma validación en toda la app: marca en rojo cada campo
 * obligatorio que falte o esté mal, lleva el foco al primero y no envía nada
 * hasta que estén completos. El servidor vuelve a validar.
 *
 * No se vacía después de enviar: si el servidor rechaza los datos, la persona
 * conserva lo que escribió.
 */
export function Formulario({
  accion,
  className = "",
  ref,
  children,
}: {
  accion: (datos: FormData) => void;
  className?: string;
  ref?: Ref<HTMLFormElement>;
  children: ReactNode;
}) {
  const t = useTranslations("comun.obligatorios");
  const [errores, setErrores] = useState<Record<string, string>>({});

  function mensajeDe(control: Control) {
    const v = control.validity;
    if (v.valueMissing || estaVacio(control)) return t("falta");
    if (v.customError) return control.validationMessage;
    if (v.typeMismatch && control.type === "email") return t("correo");
    if (v.tooShort) return t("corto", { minimo: (control as HTMLInputElement).minLength });
    if (v.rangeUnderflow) return t("minimo", { minimo: (control as HTMLInputElement).min });
    if (v.rangeOverflow) return t("maximo", { maximo: (control as HTMLInputElement).max });
    return t("formato");
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const controles = controlesDe(formulario);
    const invalidos = controles.filter((c) => !esValido(c));
    for (const c of controles) c.removeAttribute("aria-invalid");
    for (const c of invalidos) c.setAttribute("aria-invalid", "true");
    setErrores(Object.fromEntries(invalidos.map((c) => [claveDe(c), mensajeDe(c)])));
    if (invalidos[0]) {
      invalidos[0].focus();
      return;
    }
    const datos = new FormData(formulario);
    startTransition(() => accion(datos));
  }

  // Al corregir un campo marcado, su aviso desaparece de inmediato.
  function corregir(evento: FormEvent<HTMLFormElement>) {
    const control = evento.target as Control;
    const clave = claveDe(control);
    if (!(clave in errores) || !esValido(control)) return;
    control.removeAttribute("aria-invalid");
    setErrores((previos) =>
      Object.fromEntries(Object.entries(previos).filter(([k]) => k !== clave)),
    );
  }

  return (
    <ErroresDelFormulario value={errores}>
      <form
        ref={ref}
        action={accion}
        onSubmit={enviar}
        onInput={corregir}
        noValidate
        className={`group/form ${className}`}
      >
        <NotaObligatorios />
        {children}
        {Object.keys(errores).length > 0 ? <Mensaje tipo="error" texto={t("resumen")} /> : null}
      </form>
    </ErroresDelFormulario>
  );
}
