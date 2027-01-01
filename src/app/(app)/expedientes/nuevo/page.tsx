import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { requerirModulo } from "@/features/cuentas/contexto";
import { obtenerMiembros, obtenerPersonasOpcion } from "@/features/expedientes/consultas";
import { FormularioExpediente } from "@/features/expedientes/FormularioExpediente";
import type { Plantilla } from "@/features/procesos/esquema";
import { hoyCostaRica } from "@/lib/plazos";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("expedientes");
  return { title: t("nuevo.encabezado") };
}

export default async function PaginaNuevoExpediente({
  searchParams,
}: {
  searchParams: Promise<{ cliente?: string }>;
}) {
  const { cliente } = await searchParams;
  const { supabase, despachoId, usuario } = await requerirModulo("expedientes");
  const t = await getTranslations("expedientes.nuevo");

  const [clientes, contrapartes, miembros, { data: plantillas }] = await Promise.all([
    obtenerPersonasOpcion("cliente"),
    obtenerPersonasOpcion("contraparte"),
    obtenerMiembros(),
    supabase
      .from("plantillas_proceso")
      .select("id, nombre, campos, honorarios_sugeridos")
      .eq("despacho_id", despachoId)
      .eq("vigente", true)
      .eq("archivada", false)
      .order("nombre")
      .returns<Pick<Plantilla, "id" | "nombre" | "campos" | "honorarios_sugeridos">[]>(),
  ]);

  return (
    <div className="max-w-3xl">
      <EncabezadoPagina titulo={t("encabezado")} descripcion={t("descripcion")} />
      <div className="mt-8">
        <FormularioExpediente
          clientes={clientes}
          contrapartes={contrapartes}
          miembros={miembros}
          usuarioId={usuario.id}
          hoy={hoyCostaRica()}
          clienteInicial={cliente}
          plantillas={(plantillas ?? []).map((p) => ({
            id: p.id,
            nombre: p.nombre,
            campos: p.campos,
            honorarios: p.honorarios_sugeridos,
          }))}
        />
      </div>
    </div>
  );
}
