import { metadatosDeModulo, PaginaModulo } from "@/features/modulos/PaginaModulo";

export const generateMetadata = metadatosDeModulo("cobros");

export default function PaginaCobros() {
  return <PaginaModulo id="cobros" />;
}
