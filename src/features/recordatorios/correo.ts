import "server-only";

/**
 * Envío de correo por la API REST de Resend (plan gratuito: 3 000 correos al
 * mes, 100 por día). Sin RESEND_API_KEY no se envía nada y los recordatorios
 * quedan solo dentro de la app (escritorio y agenda).
 */
export async function enviarCorreo(mensaje: { para: string; asunto: string; texto: string }) {
  const llave = process.env.RESEND_API_KEY;
  const remitente = process.env.CORREO_REMITENTE;
  if (!llave || !remitente) return false;

  const respuesta = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${llave}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: remitente,
      to: [mensaje.para],
      subject: mensaje.asunto,
      text: mensaje.texto,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  return respuesta.ok;
}
