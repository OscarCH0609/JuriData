import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { obtenerSesion } from "@/features/cuentas/contexto";
import { FormularioBienvenida } from "@/features/cuentas/FormularioBienvenida";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("cuentas.bienvenida");
  return { title: t("titulo") };
}

export default async function PaginaBienvenida() {
  const { perfil, membresia } = await obtenerSesion();
  if (membresia) redirect("/escritorio");
  const t = await getTranslations("cuentas.bienvenida");

  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <h1 className="font-serif text-4xl leading-tight font-medium">
        {perfil.nombre ? t("saludoNombre", { nombre: perfil.nombre }) : t("saludo")}
      </h1>
      <p className="text-sepia mt-3 text-lg">{t("descripcion")}</p>
      <FormularioBienvenida />
    </main>
  );
}
