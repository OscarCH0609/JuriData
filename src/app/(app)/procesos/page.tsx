import { metadatosDeModulo, PaginaModulo } from "@/features/modulos/PaginaModulo";

export const generateMetadata = metadatosDeModulo("procesos");

export default function PaginaProcesos() {
  return <PaginaModulo id="procesos" />;
}
