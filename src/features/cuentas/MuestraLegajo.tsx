import { getTranslations } from "next-intl/server";

type EstadoMuestra = "completada" | "porVencer" | "pendiente";

/**
 * Muestra estática del legajo foliado para la pantalla de ingreso: enseña en
 * un vistazo qué hace la app. Los datos son ficticios y se rotulan como tales.
 */
export async function MuestraLegajo() {
  const t = await getTranslations("cuentas.ingresar.muestra");
  const etapas: { clave: string; estado: EstadoMuestra }[] = [
    { clave: "e1", estado: "completada" },
    { clave: "e2", estado: "completada" },
    { clave: "e3", estado: "porVencer" },
    { clave: "e4", estado: "pendiente" },
  ];
  const color: Record<EstadoMuestra, string> = {
    completada: "text-exito",
    porVencer: "text-alerta",
    pendiente: "text-tenue",
  };

  return (
    <figure className="w-full max-w-lg">
      <div className="bg-superficie rounded-panel shadow-panel px-7 py-6">
        <p className="text-tenue text-sm tabular-nums">{t("numero")}</p>
        <p className="mt-1 text-lg leading-snug font-semibold">{t("titulo")}</p>
        <p className="text-tenue mt-1 text-sm">{t("partes")}</p>
        <ol className="mt-6">
          {etapas.map((e, i) => (
            <li
              key={e.clave}
              className="border-regla grid grid-cols-[3rem_1fr] gap-4 border-t py-3"
            >
              <span
                className={`text-base font-semibold tabular-nums ${e.estado === "porVencer" ? "text-acento" : "text-tenue"}`}
              >
                {t("folio", { numero: i + 1 })}
              </span>
              <span>
                <span
                  className={`block ${e.estado === "completada" ? "text-tenue" : "font-semibold"}`}
                >
                  {t(`${e.clave}.nombre`)}
                </span>
                <span className={`block text-sm tabular-nums ${color[e.estado]}`}>
                  {t(`${e.clave}.estado`)}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <figcaption className="text-tenue mt-4 text-sm">{t("rotulo")}</figcaption>
    </figure>
  );
}
