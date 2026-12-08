import { metadatosDeModulo, PaginaModulo } from "@/features/modulos/PaginaModulo";

export const generateMetadata = metadatosDeModulo("reportes");

export default function PaginaReportes() {
  return <PaginaModulo id="reportes" />;
}
