import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { EncabezadoPagina } from "@/components/ui/EncabezadoPagina";
import { obtenerContexto } from "@/features/cuentas/contexto";
import { SubnavConfiguracion } from "@/features/configuracion/SubnavConfiguracion";

// Secciones implementadas hasta ahora; las fases siguientes agregan las suyas.
const DISPONIBLES = [
  "preferencias",
  "perfil",
  "despacho",
  "equipo",
  "areas",
  "diasInhabiles",
  "tarifas",
  "integraciones",
];

export default async function LayoutConfiguracion({ children }: { children: ReactNode }) {
  const t = await getTranslations("modulos.configuracion");
  const { esAdmin } = await obtenerContexto();

  return (
    <div className="max-w-3xl">
      <EncabezadoPagina titulo={t("titulo")} descripcion={t("descripcion")} />
      <SubnavConfiguracion esAdmin={esAdmin} disponibles={DISPONIBLES} />
      <div className="mt-8">{children}</div>
    </div>
  );
}
