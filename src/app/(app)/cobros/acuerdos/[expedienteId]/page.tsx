import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Campo } from "@/components/ui/Campo";
import { claseControl, claseEnlace } from "@/components/ui/clases";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { guardarAcuerdo } from "@/features/cobros/acciones";
import { CamposAcuerdo } from "@/features/cobros/CamposAcuerdo";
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
        <Link
          href={`/cobros/clientes/${exp.cliente_id}?expediente=${exp.id}`}
          className={claseEnlace}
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
        <CamposAcuerdo inicial={acuerdo} />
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
