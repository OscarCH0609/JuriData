import { metadatosDeModulo, PaginaModulo } from "@/features/modulos/PaginaModulo";

export const generateMetadata = metadatosDeModulo("expedientes");

export default function PaginaExpedientes() {
  return <PaginaModulo id="expedientes" />;
}
