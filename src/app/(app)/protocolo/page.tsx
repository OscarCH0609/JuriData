import { metadatosDeModulo, PaginaModulo } from "@/features/modulos/PaginaModulo";

export const generateMetadata = metadatosDeModulo("protocolo");

export default function PaginaProtocolo() {
  return <PaginaModulo id="protocolo" />;
}
