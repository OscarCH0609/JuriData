import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Cifrado simétrico AES-256-GCM para los tokens OAuth.
 * Formato: v1.<iv base64url>.<tag base64url>.<texto cifrado base64url>
 * GCM autentica el contenido: si alguien altera el valor guardado, descifrar falla.
 */
function llave(): Buffer {
  const cruda = process.env.TOKEN_ENCRYPTION_KEY;
  if (!cruda) throw new Error("Falta TOKEN_ENCRYPTION_KEY.");
  const bytes = Buffer.from(cruda, "base64");
  if (bytes.length !== 32) throw new Error("TOKEN_ENCRYPTION_KEY debe tener 32 bytes en base64.");
  return bytes;
}

export function cifrar(texto: string): string {
  const iv = randomBytes(12);
  const cifrador = createCipheriv("aes-256-gcm", llave(), iv);
  const datos = Buffer.concat([cifrador.update(texto, "utf8"), cifrador.final()]);
  const tag = cifrador.getAuthTag();
  return [
    "v1",
    iv.toString("base64url"),
    tag.toString("base64url"),
    datos.toString("base64url"),
  ].join(".");
}

export function descifrar(valor: string): string {
  const [version, iv, tag, datos] = valor.split(".");
  if (version !== "v1" || !iv || !tag || !datos) throw new Error("Formato de cifrado desconocido.");
  const descifrador = createDecipheriv("aes-256-gcm", llave(), Buffer.from(iv, "base64url"));
  descifrador.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([
    descifrador.update(Buffer.from(datos, "base64url")),
    descifrador.final(),
  ]).toString("utf8");
}
