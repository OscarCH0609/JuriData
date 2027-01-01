import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Campo } from "@/components/ui/Campo";
import { claseControl, claseEnlace } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { guardarAcuerdo } from "@/features/cobros/acciones";
import { TIPOS_ACUERDO } from "@/features/cobros/constantes";
import { FormularioAccion } from "@/features/configuracion/FormularioAccion";
import { requerirModulo } from "@/features/cuentas/contexto";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("cobros.acuerdo");
  return { title: t("titulo") };
}

export default async function PaginaAcuerdo({
  params,
}: {
  params: Promise<{ expedienteId: string }>;
}) {
  const { expedienteId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(expedienteId)) notFound();
  const { supabase } = await requerirModulo("cobros");
  const t = await getTranslations("cobros.acuerdo");
  const tf = await getTranslations("cobros.formulario");

  const [{ data: exp }, { data: acuerdo }] = await Promise.all([
    supabase
      .from("expedientes")
      .select("id, numero, titulo, cliente_id")
      .eq("id", expedienteId)
      .maybeSingle<{ id: string; numero: string; titulo: string; cliente_id: string }>(),
    supabase
      .from("acuerdos_honorarios")
      .select("tipo, moneda, monto, porcentaje, notas")
      .eq("expediente_id", expedienteId)
      .maybeSingle<{
        tipo: string;
        moneda: string;
        monto: number | null;
        porcentaje: number | null;
        notas: string | null;
      }>(),
  ]);
  if (!exp) notFound();

  return (
    <div className="max-w-2xl">
      <EncabezadoPagina titulo={t("titulo")} descripcion={`${exp.numero} · ${exp.titulo}`} />
      <p className="mt-4">
        <Link href={`/expedientes/${exp.id}`} className={claseEnlace}>
          {t("volverExpediente")}
        </Link>
        <Link
          href={`/cobros/clientes/${exp.cliente_id}?expediente=${exp.id}`}
          className={`${claseEnlace} ml-6`}
        >
          {t("verEstadoCuenta")}
        </Link>
      </p>
      <FormularioAccion
        accion={guardarAcuerdo}
        textoBoton={t("guardar")}
        className="mt-8 space-y-6"
      >
        <input type="hidden" name="expediente_id" value={exp.id} />
        <fieldset>
          <legend className="text-sm font-semibold">{t("tipo")}</legend>
          <div className="mt-2 space-y-2">
            {TIPOS_ACUERDO.map((tipo) => (
              <label key={tipo} className="flex items-start gap-2">
                <input
                  type="radio"
                  name="tipo"
                  value={tipo}
                  defaultChecked={(acuerdo?.tipo ?? "fijo") === tipo}
                  className="mt-1 size-4"
                />
                <span>
                  {t(`tipos.${tipo}`)}
                  <span className="text-tenue block text-sm">{t(`tiposAyuda.${tipo}`)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-6 sm:grid-cols-3">
          <Campo id="moneda" etiqueta={tf("moneda")}>
            <select
              id="moneda"
              name="moneda"
              defaultValue={acuerdo?.moneda ?? "CRC"}
              className={claseControl}
            >
              <option value="CRC">{tf("monedas.CRC")}</option>
              <option value="USD">{tf("monedas.USD")}</option>
            </select>
          </Campo>
          <Campo id="monto" etiqueta={t("monto")} ayuda={t("montoAyuda")}>
            <input
              id="monto"
              name="monto"
              type="number"
              min={0}
              step="0.01"
              defaultValue={acuerdo?.monto ?? ""}
              className={`${claseControl} tabular-nums`}
            />
          </Campo>
          <Campo id="porcentaje" etiqueta={t("porcentaje")} ayuda={t("porcentajeAyuda")}>
            <input
              id="porcentaje"
              name="porcentaje"
              type="number"
              min={0}
              max={100}
              step="0.01"
              defaultValue={acuerdo?.porcentaje ?? ""}
              className={`${claseControl} tabular-nums`}
            />
          </Campo>
        </div>
        <Campo id="notas" etiqueta={t("notas")} ayuda={t("notasAyuda")}>
          <textarea
            id="notas"
            name="notas"
            rows={4}
            maxLength={2000}
            defaultValue={acuerdo?.notas ?? ""}
            className={claseControl}
          />
        </Campo>
      </FormularioAccion>
    </div>
  );
}
