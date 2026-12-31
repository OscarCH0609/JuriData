import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { obtenerContexto } from "@/features/cuentas/contexto";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("configuracion.secciones");
  return { title: t("integraciones") };
}

export default async function PaginaIntegraciones() {
  const t = await getTranslations("configuracion.integraciones");
  await obtenerContexto();

  return (
    <ul className="divide-regla border-regla divide-y border-t border-b">
      <li className="grid grid-cols-[1fr_auto] gap-4 py-5">
        <div>
          <p className="font-semibold">{t("calendar")}</p>
          <p className="text-sepia text-sm">{t("calendarDescripcion")}</p>
        </div>
        <p className="text-sepia text-sm">{t("proximamente")}</p>
      </li>
    </ul>
  );
}
