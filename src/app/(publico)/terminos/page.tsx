import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PaginaLegal } from "@/features/legal/PaginaLegal";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal.terminos");
  return { title: t("titulo"), robots: { index: true, follow: true } };
}

export default function Pagina() {
  return <PaginaLegal documento="terminos" />;
}
