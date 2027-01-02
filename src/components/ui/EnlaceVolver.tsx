import Link from "next/link";
import estilos from "./EnlaceVolver.module.scss";

/**
 * Botón de ícono para retroceder. El ícono es «arrow-left» de Bootstrap Icons
 * (MIT); `texto` dice a dónde lleva, para lectores de pantalla y al pasar el mouse.
 */
export function EnlaceVolver({ href, texto }: { href: string; texto: string }) {
  return (
    <Link
      href={href}
      aria-label={texto}
      title={texto}
      className={`${estilos.btn} ${estilos.volver}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        fill="currentColor"
        viewBox="0 0 16 16"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M15 8a.5.5 0 0 0-.5-.5H2.707l3.147-3.146a.5.5 0 1 0-.708-.708l-4 4a.5.5 0 0 0 0 .708l4 4a.5.5 0 0 0 .708-.708L2.707 8.5H14.5A.5.5 0 0 0 15 8"
        />
      </svg>
    </Link>
  );
}
