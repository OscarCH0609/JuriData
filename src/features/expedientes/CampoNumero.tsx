"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Campo } from "@/components/ui/Campo";
import { claseControl } from "@/components/ui/clases";
import { normalizarNumero } from "@/lib/texto";
import { consultarNumero, type UsoDeNumero } from "./acciones";

/**
 * Número de expediente digitado por la persona. Mientras escribe se revisa que
 * no exista; si ya se usó, lo dice en rojo y el formulario no deja guardar.
 */
export function CampoNumero({
  id,
  inicial = "",
  expedienteId,
  errorServidor,
}: {
  id: string;
  inicial?: string;
  /** Al editar: el propio expediente no cuenta como repetido. */
  expedienteId?: string;
  errorServidor?: string;
}) {
  const t = useTranslations("expedientes.numero");
  const control = useRef<HTMLInputElement>(null);
  const [valor, setValor] = useState(inicial);
  const [respuesta, setRespuesta] = useState<{ numero: string; uso: UsoDeNumero | null }>();

  const numero = normalizarNumero(valor);
  const sinCambios = numero === normalizarNumero(inicial);
  const revisado = respuesta?.numero === numero;
  const uso = revisado ? respuesta.uso : null;
  const mensaje = uso ? t("usado", { numero: uso.numero, titulo: uso.titulo }) : "";

  useEffect(() => {
    if (!numero || sinCambios) return;
    let vigente = true;
    const temporizador = setTimeout(async () => {
      const encontrado = await consultarNumero(numero, expedienteId);
      if (vigente) setRespuesta({ numero, uso: encontrado });
    }, 350);
    return () => {
      vigente = false;
      clearTimeout(temporizador);
    };
  }, [numero, sinCambios, expedienteId]);

  // Con esto <Formulario> lo trata como cualquier otro campo inválido.
  useEffect(() => {
    control.current?.setCustomValidity(mensaje);
  }, [mensaje]);

  const ayuda = !numero || sinCambios ? t("ayuda") : revisado ? t("disponible") : t("revisando");

  return (
    <Campo
      requerido
      id={id}
      etiqueta={t("etiqueta")}
      ayuda={ayuda}
      error={mensaje || (valor === inicial || !revisado ? errorServidor : undefined) || undefined}
    >
      <input
        ref={control}
        id={id}
        name="numero"
        required
        maxLength={40}
        autoComplete="off"
        spellCheck={false}
        value={valor}
        // Antes de que <Formulario> lo revise: el aviso era del número anterior.
        onInput={(e) => e.currentTarget.setCustomValidity("")}
        onChange={(e) => setValor(e.target.value)}
        aria-invalid={uso ? true : undefined}
        aria-describedby={uso ? `${id}-error` : `${id}-ayuda`}
        className={`${claseControl} uppercase tabular-nums`}
      />
    </Campo>
  );
}
