"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { claseBotonPrimario, claseBotonSecundario, claseControl } from "@/components/ui/clases";
import { Mensaje } from "@/components/ui/Mensaje";
import { csvAObjetos, leerCsv } from "@/lib/csv";
import { leerEstadoCivil } from "@/lib/estadoCivil";
import { deducirTipo } from "@/lib/identificacion";
import { importarPersonas } from "./acciones";
import { esquemaPersona } from "./esquema";

function aPersona(f: Record<string, string>) {
  const identificacion = f.identificacion ?? f.cedula ?? "";
  const tipoId = deducirTipo(identificacion);
  const tipo =
    f.tipo === "juridica" || tipoId === "cedula_juridica"
      ? ("juridica" as const)
      : ("fisica" as const);
  return {
    relacion: f.relacion === "contraparte" ? "contraparte" : "cliente",
    tipo,
    tipo_identificacion: identificacion ? (tipoId ?? "pasaporte") : null,
    identificacion,
    nombre: f.nombre ?? "",
    telefono: f.telefono ?? "",
    correo: f.correo ?? "",
    provincia: f.provincia ?? "",
    canton: f.canton ?? "",
    distrito: f.distrito ?? "",
    direccion: f.direccion ?? "",
    ocupacion: f.ocupacion ?? "",
    estado_civil: leerEstadoCivil(f.estado_civil ?? ""),
    notas: f.notas ?? "",
  };
}

export function ImportarCsv() {
  const t = useTranslations("clientes.importacion");
  const [filas, setFilas] = useState<ReturnType<typeof aPersona>[]>([]);
  const [resultado, setResultado] = useState<{ importadas: number; rechazadas: number } | null>(
    null,
  );
  const [pendiente, iniciar] = useTransition();

  const validas = filas.filter((f) => esquemaPersona.safeParse(f).success);

  return (
    <div className="space-y-6">
      <p className="text-tenue">{t("instrucciones")}</p>
      <code className="bg-fondo rounded-control block p-3 text-sm">{t("columnas")}</code>
      <div>
        <label htmlFor="archivo" className="font-semibold">
          {t("archivo")}
        </label>
        <input
          id="archivo"
          type="file"
          accept=".csv,text/csv"
          className={`${claseControl} mt-1`}
          onChange={async (e) => {
            const archivo = e.target.files?.[0];
            setResultado(null);
            if (!archivo) return setFilas([]);
            setFilas(
              csvAObjetos(leerCsv(await archivo.text()))
                .slice(0, 2000)
                .map(aPersona),
            );
          }}
        />
      </div>

      {filas.length > 0 ? (
        <>
          <p>{t("resumen", { total: filas.length, validas: validas.length })}</p>
          <table className="w-full text-left text-sm">
            <caption className="sr-only">{t("vistaPrevia")}</caption>
            <thead className="text-tenue border-regla border-b">
              <tr>
                <th scope="col" className="py-2 pr-3">
                  {t("estado")}
                </th>
                <th scope="col" className="py-2 pr-3">
                  {t("nombre")}
                </th>
                <th scope="col" className="py-2 pr-3">
                  {t("identificacion")}
                </th>
                <th scope="col" className="py-2">
                  {t("relacion")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-regla divide-y">
              {filas.slice(0, 50).map((f, i) => {
                const ok = esquemaPersona.safeParse(f).success;
                return (
                  <tr key={i}>
                    <td className={`py-2 pr-3 ${ok ? "text-exito" : "text-peligro"}`}>
                      {ok ? t("valida") : t("invalida")}
                    </td>
                    <td className="py-2 pr-3">{f.nombre}</td>
                    <td className="py-2 pr-3 tabular-nums">{f.identificacion}</td>
                    <td className="py-2">{f.relacion}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="flex gap-4">
            <button
              type="button"
              disabled={pendiente || validas.length === 0}
              className={claseBotonPrimario}
              onClick={() => iniciar(async () => setResultado(await importarPersonas(validas)))}
            >
              {t("importar", { total: validas.length })}
            </button>
            <Link href="/clientes" className={claseBotonSecundario}>
              {t("volver")}
            </Link>
          </div>
        </>
      ) : null}

      {resultado ? (
        <Mensaje
          tipo={resultado.importadas > 0 ? "exito" : "error"}
          texto={t("resultado", resultado)}
        />
      ) : null}
    </div>
  );
}
