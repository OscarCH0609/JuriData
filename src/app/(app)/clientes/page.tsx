import { metadatosDeModulo, PaginaModulo } from "@/features/modulos/PaginaModulo";

export const generateMetadata = metadatosDeModulo("clientes");

export default function PaginaClientes() {
  return <PaginaModulo id="clientes" />;
}
