import { getTranslations } from "next-intl/server";
import { obtenerFotos } from "./consultas";
import { GaleriaFotos } from "./GaleriaFotos";

/** Fotos del documento de identidad y otras del cliente. */
export async function SeccionFotos({
  despachoId,
  personaId,
}: {
  despachoId: string;
  personaId: string;
}) {
  const t = await getTranslations("clientes.fotos");
  const fotos = await obtenerFotos(despachoId, personaId);
  return (
    <section id="fotos" className="tarjeta mt-5">
      <h2 className="text-lg font-semibold">{t("titulo")}</h2>
      <p className="text-tenue mt-1 text-sm">{t("descripcion")}</p>
      <GaleriaFotos despachoId={despachoId} personaId={personaId} fotos={fotos} />
    </section>
  );
}
