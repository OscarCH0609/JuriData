import { metadatosDeModulo, PaginaModulo } from "@/features/modulos/PaginaModulo";

export const generateMetadata = metadatosDeModulo("escritorio");

export default function PaginaEscritorio() {
  return <PaginaModulo id="escritorio" />;
}
