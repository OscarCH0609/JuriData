import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { claseBotonSecundario, claseEnlace } from "@/components/ui/clases";
import { Mensaje } from "@/components/ui/Mensaje";
import { ingresarConGoogle } from "@/features/cuentas/acciones";
import { FormularioIngreso } from "@/features/cuentas/FormulariosAcceso";
import { MarcoAcceso } from "@/features/cuentas/MarcoAcceso";
import { googleDisponible } from "@/features/cuentas/proveedores";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("cuentas.ingresar");
  return { title: t("titulo") };
}

export default async function PaginaIngresar({
  searchParams,
}: {
  searchParams: Promise<{ siguiente?: string; error?: string }>;
}) {
  const { siguiente, error } = await searchParams;
  const destino = siguiente && /^\/(?!\/)/.test(siguiente) ? siguiente : "/escritorio";
  const t = await getTranslations("cuentas.ingresar");
  const tAcceso = await getTranslations("cuentas.acceso");
  const conGoogle = await googleDisponible();

  return (
    <MarcoAcceso
      titulo={t("titulo")}
      descripcion={t(conGoogle ? "descripcion" : "descripcionSinGoogle")}
    >
      <FormularioIngreso siguiente={destino} />

      {conGoogle ? (
        <>
          <div className="text-tenue my-8 flex items-center gap-4 text-sm">
            <span className="bg-regla h-px flex-1" aria-hidden="true" />
            {tAcceso("o")}
            <span className="bg-regla h-px flex-1" aria-hidden="true" />
          </div>

          <form action={ingresarConGoogle}>
            <input type="hidden" name="siguiente" value={destino} />
            <button type="submit" className={`${claseBotonSecundario} w-full py-3`}>
              {t("continuarConGoogle")}
            </button>
          </form>
          <p className="text-tenue mt-3 text-sm">{t("aviso")}</p>
        </>
      ) : null}
      {error ? (
        <div className="mt-4">
          <Mensaje tipo="error" texto={t(error === "codigo" ? "errorEnlace" : "error")} />
        </div>
      ) : null}
      <p className="mt-8">
        {tAcceso("sinCuenta")}{" "}
        <Link href="/registro" className={claseEnlace}>
          {tAcceso("crearCuenta")}
        </Link>
      </p>
    </MarcoAcceso>
  );
}
