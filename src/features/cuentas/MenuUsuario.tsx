import { getTranslations } from "next-intl/server";

/** Nombre del usuario, despacho y botón para cerrar sesión. */
export async function MenuUsuario({ nombre, despacho }: { nombre: string; despacho: string }) {
  const t = await getTranslations("cuentas");
  return (
    <div className="pl-4 text-sm">
      <p className="font-semibold">{nombre}</p>
      <p className="text-sepia">{despacho}</p>
      <form action="/auth/salir" method="post" className="mt-2">
        <button
          type="submit"
          className="text-acento underline underline-offset-2 hover:no-underline"
        >
          {t("salir")}
        </button>
      </form>
    </div>
  );
}
