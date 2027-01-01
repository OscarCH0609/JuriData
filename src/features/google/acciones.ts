"use server";

import { revalidatePath } from "next/cache";
import { obtenerContexto } from "@/features/cuentas/contexto";
import { descifrar } from "@/lib/cifrado";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { revocar } from "./api";
import { sincronizarUsuario } from "./sincronizacion";

export async function sincronizarAhora() {
  const { usuario } = await obtenerContexto();
  await sincronizarUsuario(usuario.id);
  revalidatePath("/configuracion/integraciones");
  revalidatePath("/agenda");
}

/** Revoca el permiso en Google y borra los tokens. Los eventos ya copiados se quedan. */
export async function desconectarGoogle() {
  const { usuario } = await obtenerContexto();
  const admin = crearClienteAdmin();
  const { data } = await admin
    .from("integraciones_google")
    .select("refresh_token_cifrado")
    .eq("usuario_id", usuario.id)
    .maybeSingle<{ refresh_token_cifrado: string }>();
  if (data) {
    try {
      await revocar(descifrar(data.refresh_token_cifrado));
    } catch {
      // si la llave cambió o el token ya no sirve, igual se borra la fila
    }
    await admin.from("integraciones_google").delete().eq("usuario_id", usuario.id);
  }
  revalidatePath("/configuracion/integraciones");
}
