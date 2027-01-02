import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { obtenerPersona } from "@/features/clientes/consultas";
import { FormularioPersona } from "@/features/clientes/FormularioPersona";
import { SeccionFotos } from "@/features/clientes/SeccionFotos";
import { requerirModulo } from "@/features/cuentas/contexto";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("clientes");
  return { title: t("editar") };
}

export default async function PaginaEditarPersona({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { despachoId } = await requerirModulo("clientes");
  const p = await obtenerPersona(id);
  const t = await getTranslations("clientes");

  return (
    <div className="max-w-3xl">
      <EncabezadoPagina titulo={t("editarNombre", { nombre: p.nombre })} />
      <div className="mt-8">
        <FormularioPersona
          despachoId={despachoId}
          id={p.id}
          inicial={{
            relacion: p.relacion,
            tipo: p.tipo,
            tipo_identificacion: p.tipo_identificacion,
            identificacion: p.identificacion ?? "",
            nombre: p.nombre,
            telefono: p.telefono ?? "",
            correo: p.correo ?? "",
            provincia: p.provincia ?? "",
            canton: p.canton ?? "",
            distrito: p.distrito ?? "",
            direccion: p.direccion ?? "",
            ocupacion: p.ocupacion ?? "",
            estado_civil: p.estado_civil ?? "",
            notas: p.notas ?? "",
            idioma: p.idioma ?? "es",
          }}
        />
      </div>
      <SeccionFotos despachoId={despachoId} personaId={p.id} />
    </div>
  );
}
