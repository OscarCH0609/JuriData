import { metadatosDeModulo, PaginaModulo } from "@/features/modulos/PaginaModulo";

export const generateMetadata = metadatosDeModulo("configuracion");

export default function PaginaConfiguracion() {
  return <PaginaModulo id="configuracion" />;
}
