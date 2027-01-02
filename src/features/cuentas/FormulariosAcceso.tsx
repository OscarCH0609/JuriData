"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Campo } from "@/components/ui/Campo";
import { claseBotonPrimario, claseControl, claseEnlace } from "@/components/ui/clases";
import { Formulario } from "@/components/ui/Formulario";
import { Mensaje } from "@/components/ui/Mensaje";
import {
  cambiarContrasena,
  ingresarConContrasena,
  registrarConContrasena,
  solicitarRecuperacion,
  type EstadoContrasena,
  type EstadoIngreso,
  type EstadoRecuperar,
  type EstadoRegistro,
} from "./acciones";

const claseBotonAncho = `${claseBotonPrimario} w-full py-3`;

function CampoCorreo({ etiqueta }: { etiqueta: string }) {
  return (
    <Campo requerido id="correo" etiqueta={etiqueta}>
      <input
        id="correo"
        name="correo"
        type="email"
        required
        autoComplete="email"
        spellCheck={false}
        className={claseControl}
      />
    </Campo>
  );
}

function CampoContrasena({
  id = "contrasena",
  etiqueta,
  ayuda,
  nueva,
}: {
  id?: string;
  etiqueta: string;
  ayuda?: string;
  nueva?: boolean;
}) {
  return (
    <Campo requerido id={id} etiqueta={etiqueta} ayuda={ayuda}>
      <input
        id={id}
        name={id}
        type="password"
        required
        minLength={nueva ? 10 : undefined}
        maxLength={72}
        autoComplete={nueva ? "new-password" : "current-password"}
        aria-describedby={ayuda ? `${id}-ayuda` : undefined}
        className={claseControl}
      />
    </Campo>
  );
}

/** Ingreso con correo y contraseña. */
export function FormularioIngreso({ siguiente }: { siguiente: string }) {
  const t = useTranslations("cuentas.acceso");
  const [estado, accion, pendiente] = useActionState<EstadoIngreso, FormData>(
    ingresarConContrasena,
    {},
  );
  return (
    <Formulario accion={accion} className="space-y-4">
      <input type="hidden" name="siguiente" value={siguiente} />
      <CampoCorreo etiqueta={t("correo")} />
      <div>
        <CampoContrasena etiqueta={t("contrasena")} />
        <Link href="/recuperar" className={`${claseEnlace} mt-2 inline-block text-sm`}>
          {t("olvide")}
        </Link>
      </div>
      <button type="submit" disabled={pendiente} className={claseBotonAncho}>
        {pendiente ? t("ingresando") : t("ingresar")}
      </button>
      {estado.error ? <Mensaje tipo="error" texto={t(`errores.${estado.error}`)} /> : null}
      {estado.error === "credenciales" ? (
        <p className="text-tenue text-sm">{t("sinContrasenaAun")}</p>
      ) : null}
    </Formulario>
  );
}

/** Crear una cuenta con correo y contraseña. */
export function FormularioRegistro() {
  const t = useTranslations("cuentas.acceso");
  const [estado, accion, pendiente] = useActionState<EstadoRegistro, FormData>(
    registrarConContrasena,
    {},
  );
  if (estado.estado === "confirmar") {
    return <Mensaje tipo="exito" texto={t("confirmaCorreo")} />;
  }
  if (estado.estado === "yaExiste") {
    return (
      <div className="space-y-3">
        <p>{t("yaExiste")}</p>
        <Link href="/recuperar" className={claseEnlace}>
          {t("crearContrasena")}
        </Link>
      </div>
    );
  }
  return (
    <Formulario accion={accion} className="space-y-4">
      <Campo requerido id="nombre" etiqueta={t("nombre")}>
        <input
          id="nombre"
          name="nombre"
          required
          minLength={2}
          maxLength={200}
          autoComplete="name"
          className={claseControl}
        />
      </Campo>
      <CampoCorreo etiqueta={t("correo")} />
      <CampoContrasena etiqueta={t("contrasena")} ayuda={t("reglaContrasena")} nueva />
      <button type="submit" disabled={pendiente} className={claseBotonAncho}>
        {pendiente ? t("creando") : t("crearCuenta")}
      </button>
      {estado.error ? <Mensaje tipo="error" texto={t(`errores.${estado.error}`)} /> : null}
    </Formulario>
  );
}

/** Pedir el enlace para elegir una contraseña nueva. */
export function FormularioRecuperar() {
  const t = useTranslations("cuentas.acceso");
  const [estado, accion, pendiente] = useActionState<EstadoRecuperar, FormData>(
    solicitarRecuperacion,
    {},
  );
  if (estado.estado === "enviado") {
    return <Mensaje tipo="exito" texto={t("recuperacionEnviada")} />;
  }
  return (
    <Formulario accion={accion} className="space-y-4">
      <CampoCorreo etiqueta={t("correo")} />
      <button type="submit" disabled={pendiente} className={claseBotonAncho}>
        {t("enviarRecuperacion")}
      </button>
      {estado.error ? <Mensaje tipo="error" texto={t(`errores.${estado.error}`)} /> : null}
    </Formulario>
  );
}

/** Elegir o cambiar la contraseña (Configuración → Perfil). */
export function FormularioContrasena() {
  const t = useTranslations("cuentas.acceso");
  const [estado, accion, pendiente] = useActionState<EstadoContrasena, FormData>(
    cambiarContrasena,
    {},
  );
  return (
    <Formulario accion={accion} className="max-w-md space-y-4">
      <CampoContrasena etiqueta={t("contrasenaNueva")} ayuda={t("reglaContrasena")} nueva />
      <CampoContrasena id="confirmacion" etiqueta={t("confirmarContrasena")} nueva />
      <button type="submit" disabled={pendiente} className={claseBotonPrimario}>
        {t("guardarContrasena")}
      </button>
      {estado.ok ? <Mensaje tipo="exito" texto={t("contrasenaGuardada")} /> : null}
      {estado.error ? <Mensaje tipo="error" texto={t(`errores.${estado.error}`)} /> : null}
    </Formulario>
  );
}
