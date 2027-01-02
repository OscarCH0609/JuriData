import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { requerirModulo } from "@/features/cuentas/contexto";
import { FormularioPersona } from "@/features/clientes/FormularioPersona";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("clientes");
  return { title: t("nuevoCliente") };
}

export default async function PaginaNuevoCliente({
  searchParams,
}: {
  searchParams: Promise<{ relacion?: string }>;
}) {
  const { relacion } = await searchParams;
  const { despachoId } = await requerirModulo("clientes");
  const t = await getTranslations("clientes");
  const esContraparte = relacion === "contraparte";

  return (
    <div className="max-w-3xl">
      <EncabezadoPagina titulo={esContraparte ? t("nuevaContraparte") : t("nuevoCliente")} />
      <div className="mt-8">
        <FormularioPersona
          despachoId={despachoId}
          inicial={{
            relacion: esContraparte ? "contraparte" : "cliente",
            tipo: "fisica",
            tipo_identificacion: "cedula_fisica",
            identificacion: "",
            nombre: "",
          }}
        />
      </div>
    </div>
  );
}
