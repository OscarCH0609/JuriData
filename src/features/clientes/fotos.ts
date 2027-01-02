import { crearClienteNavegador } from "@/lib/supabase/navegador";

export const CUBETA_FOTOS = "fotos-clientes";
export const TIPOS_FOTO = ["frente", "dorso", "otra"] as const;
export type TipoFoto = (typeof TIPOS_FOTO)[number];

export const MAXIMO_OTRAS_FOTOS = 10;
const LADO_MAXIMO = 2000;
const PESO_MAXIMO = 30 * 1024 * 1024;

export interface Foto {
  ruta: string;
  tipo: TipoFoto;
  url: string;
}

/** El tipo va en el nombre del archivo: `frente-<uuid>.jpg`. */
export function tipoDeFoto(nombre: string): TipoFoto {
  return TIPOS_FOTO.find((t) => nombre.startsWith(`${t}-`)) ?? "otra";
}

/**
 * Reduce la foto y la vuelve a guardar como JPEG. Pesa menos y pierde los datos
 * que agrega el teléfono, como el lugar donde se tomó.
 */
async function prepararFoto(archivo: File): Promise<Blob> {
  if (archivo.size > PESO_MAXIMO) throw new Error("peso");
  const imagen = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  const contexto = lienzo.getContext("2d")!;
  contexto.fillStyle = "#fff";
  contexto.fillRect(0, 0, lienzo.width, lienzo.height);
  contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close();
  return new Promise((listo, fallo) =>
    lienzo.toBlob((b) => (b ? listo(b) : fallo(new Error("formato"))), "image/jpeg", 0.85),
  );
}

export type ErrorFoto = "formato" | "servidor";

/** Sube una foto al espacio privado del despacho. Devuelve el error, si hubo. */
export async function subirFoto(
  archivo: File,
  destino: { despachoId: string; personaId: string; tipo: TipoFoto },
): Promise<ErrorFoto | null> {
  let foto: Blob;
  try {
    foto = await prepararFoto(archivo);
  } catch {
    return "formato";
  }
  const { despachoId, personaId, tipo } = destino;
  const ruta = `${despachoId}/${personaId}/${tipo}-${crypto.randomUUID()}.jpg`;
  const { error } = await crearClienteNavegador()
    .storage.from(CUBETA_FOTOS)
    .upload(ruta, foto, { contentType: "image/jpeg" });
  return error ? "servidor" : null;
}

export async function borrarFoto(ruta: string): Promise<boolean> {
  const { data, error } = await crearClienteNavegador().storage.from(CUBETA_FOTOS).remove([ruta]);
  // Sin permiso, Storage no devuelve error: devuelve una lista vacía.
  return !error && data.length > 0;
}
