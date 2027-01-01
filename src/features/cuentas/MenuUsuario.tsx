import { getTranslations } from "next-intl/server";

/** Nombre del usuario, despacho y botón para cerrar sesión. */
export async function MenuUsuario({ nombre, despacho }: { nombre: string; despacho: string }) {
  const t = await getTranslations("cuentas");
  return (
    <div className="border-regla border-t px-2.5 pt-4 text-sm">
      <p className="font-semibold">{nombre}</p>
      <p className="text-tenue">{despacho}</p>
      <form action="/auth/salir" method="post" className="mt-1">
        <button
          type="submit"
          className="text-tenue hover:text-tinta rounded-control -ml-2 min-h-10 px-2 font-medium"
        >
          {t("salir")}
        </button>
      </form>
    </div>
  );
}
