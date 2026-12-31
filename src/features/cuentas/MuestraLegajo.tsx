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
    pendiente: "text-sepia",
  };

  return (
    <figure className="w-full max-w-lg">
      <div className="bg-papel border-regla border px-8 py-7 shadow-[0_1px_0_var(--color-regla),0_18px_40px_-28px_rgb(27_30_34/0.35)]">
        <p className="text-sepia text-sm tabular-nums">{t("numero")}</p>
        <p className="mt-1 font-serif text-2xl leading-snug font-medium">{t("titulo")}</p>
        <p className="text-sepia mt-1 text-sm">{t("partes")}</p>
        <ol className="mt-6">
          {etapas.map((e, i) => (
            <li
              key={e.clave}
              className="border-regla grid grid-cols-[3rem_1fr] gap-4 border-t py-3"
            >
              <span
                className={`font-serif text-lg tabular-nums ${e.estado === "porVencer" ? "text-acento" : "text-sepia"}`}
              >
                {t("folio", { numero: i + 1 })}
              </span>
              <span>
                <span
                  className={`block ${e.estado === "completada" ? "text-sepia" : "font-semibold"}`}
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
      <figcaption className="text-sepia mt-4 text-sm">{t("rotulo")}</figcaption>
    </figure>
  );
}
