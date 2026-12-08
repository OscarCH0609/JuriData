import { metadatosDeModulo, PaginaModulo } from "@/features/modulos/PaginaModulo";

export const generateMetadata = metadatosDeModulo("agenda");

export default function PaginaAgenda() {
  return <PaginaModulo id="agenda" />;
}
