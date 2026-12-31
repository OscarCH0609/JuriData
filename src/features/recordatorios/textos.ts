// Textos del correo de recordatorio. Salen en el idioma del destinatario
// (perfiles.idioma), no en el de quien creó el evento.
import en from "../../../messages/en.json";
import es from "../../../messages/es.json";

type Idioma = "es" | "en";

export function textosRecordatorio(idioma: Idioma) {
  return (idioma === "en" ? en : es).recordatorios;
}

export function interpolar(plantilla: string, valores: Record<string, string | number>) {
  return plantilla.replace(/\{(\w+)\}/g, (_, k: string) => String(valores[k] ?? ""));
}
