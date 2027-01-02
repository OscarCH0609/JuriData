"use client";

import { Camera } from "@phosphor-icons/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { claseBotonPeligro, claseBotonSecundario } from "@/components/ui/clases";
import { Mensaje } from "@/components/ui/Mensaje";
import {
  borrarFoto,
  MAXIMO_OTRAS_FOTOS,
  subirFoto,
  type ErrorFoto,
  type Foto,
  type TipoFoto,
} from "./fotos";

interface Espacio {
  clave: string;
  tipo: TipoFoto;
  foto?: Foto;
}

/** Muestra las fotos guardadas y permite agregar, abrir y eliminar. */
export function GaleriaFotos({
  despachoId,
  personaId,
  fotos,
}: {
  despachoId: string;
  personaId: string;
  fotos: Foto[];
}) {
  const t = useTranslations("clientes.fotos");
  const router = useRouter();
  const [ocupado, iniciar] = useTransition();
  const [error, setError] = useState<ErrorFoto | "eliminar" | null>(null);
  const [porEliminar, setPorEliminar] = useState<string | null>(null);

  const otras = fotos.filter((f) => f.tipo === "otra");
  const espacios: Espacio[] = [
    ...(["frente", "dorso"] as const).flatMap((tipo): Espacio[] => {
      const guardadas = fotos.filter((f) => f.tipo === tipo);
      return guardadas.length > 0
        ? guardadas.map((foto) => ({ clave: foto.ruta, tipo, foto }))
        : [{ clave: tipo, tipo }];
    }),
    ...otras.map((foto) => ({ clave: foto.ruta, tipo: "otra" as const, foto })),
    ...(otras.length < MAXIMO_OTRAS_FOTOS ? [{ clave: "otra", tipo: "otra" as const }] : []),
  ];

  const agregar = (archivo: File, tipo: TipoFoto) =>
    iniciar(async () => {
      setError(await subirFoto(archivo, { despachoId, personaId, tipo }));
      router.refresh();
    });

  const eliminar = (ruta: string) =>
    iniciar(async () => {
      setError((await borrarFoto(ruta)) ? null : "eliminar");
      setPorEliminar(null);
      router.refresh();
    });

  return (
    <>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy={ocupado}>
        {espacios.map(({ clave, tipo, foto }) => (
          <li key={clave}>
            <p className="text-sm font-medium">{t(`tipos.${tipo}`)}</p>
            {foto ? (
              <>
                <a
                  href={foto.url}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-fondo rounded-control mt-1 block overflow-hidden"
                >
                  <Image
                    src={foto.url}
                    alt={t("ver", { foto: t(`tipos.${tipo}`) })}
                    width={320}
                    height={200}
                    unoptimized
                    className="aspect-8/5 w-full object-contain"
                  />
                </a>
                <div className="mt-1 flex flex-wrap gap-2">
                  {porEliminar === foto.ruta ? (
                    <>
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => eliminar(foto.ruta)}
                        className={claseBotonPeligro}
                      >
                        {t("confirmar")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPorEliminar(null)}
                        className={claseBotonSecundario}
                      >
                        {t("conservar")}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => setPorEliminar(foto.ruta)}
                      aria-label={t("eliminarFoto", { foto: t(`tipos.${tipo}`) })}
                      className={claseBotonPeligro}
                    >
                      {t("eliminar")}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <label className="border-tenue/40 hover:bg-fondo rounded-control text-tenue has-focus-visible:outline-acento mt-1 flex aspect-8/5 cursor-pointer flex-col items-center justify-center gap-2 border border-dashed text-sm has-focus-visible:outline-2">
                <Camera size={24} aria-hidden />
                <span>{ocupado ? t("subiendo") : t("agregar")}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={ocupado}
                  aria-label={t("agregarFoto", { foto: t(`tipos.${tipo}`) })}
                  className="sr-only"
                  onChange={(e) => {
                    const archivo = e.target.files?.[0];
                    e.target.value = "";
                    if (archivo) agregar(archivo, tipo);
                  }}
                />
              </label>
            )}
          </li>
        ))}
      </ul>
      {error ? (
        <div className="mt-4">
          <Mensaje tipo="error" texto={t(`errores.${error}`)} />
        </div>
      ) : null}
    </>
  );
}
