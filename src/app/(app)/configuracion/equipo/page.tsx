import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { claseBotonPeligro, claseControl } from "@/components/ui/clases";
import { Campo } from "@/components/ui/Campo";
import {
  actualizarMiembro,
  anularInvitacion,
  invitarAsistente,
} from "@/features/configuracion/acciones";
import { FormularioAccion } from "@/features/configuracion/FormularioAccion";
import { requerirAdmin } from "@/features/cuentas/contexto";
import { googleDisponible } from "@/features/cuentas/proveedores";
import { MODULOS } from "@/features/modulos/modulos";
import type { Invitacion, Membresia, Perfil } from "@/lib/tipos";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("configuracion.secciones");
  return { title: t("equipo") };
}

async function CasillasPermisos({
  seleccionados,
  prefijo,
}: {
  seleccionados: string[];
  prefijo: string;
}) {
  const t = await getTranslations("modulos");
  const tEquipo = await getTranslations("configuracion.equipo");
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{tEquipo("permisos")}</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {MODULOS.map((m) => (
          <label key={m.id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="permisos"
              value={m.id}
              id={`${prefijo}-${m.id}`}
              defaultChecked={seleccionados.includes(m.id)}
              className="size-4"
            />
            {t(`${m.id}.titulo`)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const PERMISOS_POR_DEFECTO = ["escritorio", "clientes", "expedientes", "agenda", "cobros"];

export default async function PaginaEquipo() {
  const t = await getTranslations("configuracion.equipo");
  const formato = await getFormatter();
  const { supabase, despachoId, usuario } = await requerirAdmin();
  const conGoogle = await googleDisponible();

  const [{ data: miembros }, { data: invitaciones }] = await Promise.all([
    supabase
      .from("miembros_despacho")
      .select("*, perfil:perfiles(nombre, correo)")
      .eq("despacho_id", despachoId)
      .order("creado_en")
      .returns<(Membresia & { perfil: Pick<Perfil, "nombre" | "correo"> })[]>(),
    supabase
      .from("invitaciones")
      .select("*")
      .eq("despacho_id", despachoId)
      .is("aceptada_en", null)
      .order("creado_en", { ascending: false })
      .returns<Invitacion[]>(),
  ]);

  return (
    <div className="space-y-12">
      <section aria-labelledby="miembros">
        <h2 id="miembros" className="text-lg font-semibold">
          {t("miembros")}
        </h2>
        <ul className="lista mt-4">
          {(miembros ?? []).map((m) => (
            <li key={m.id} className="py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold">
                  {m.perfil.nombre || m.perfil.correo}
                  {m.usuario_id === usuario.id ? (
                    <span className="text-tenue ml-2 font-normal">{t("tu")}</span>
                  ) : null}
                </p>
                <p className="text-tenue text-sm">
                  {m.es_admin ? t("administrador") : t(`rol.${m.rol}`)}
                  {m.activo ? "" : ` · ${t("inactivo")}`}
                </p>
              </div>
              <p className="text-tenue text-sm">{m.perfil.correo}</p>
              {!m.es_admin ? (
                <details className="mt-3">
                  <summary className="text-acento cursor-pointer text-sm font-semibold">
                    {t("editarAcceso")}
                  </summary>
                  <FormularioAccion
                    accion={actualizarMiembro}
                    textoBoton={t("guardarAcceso")}
                    className="mt-4 space-y-4"
                  >
                    <input type="hidden" name="id" value={m.id} />
                    <CasillasPermisos seleccionados={m.permisos} prefijo={m.id} />
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        name="activo"
                        defaultChecked={m.activo}
                        className="size-4"
                      />
                      {t("accesoActivo")}
                    </label>
                  </FormularioAccion>
                </details>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="invitar">
        <h2 id="invitar" className="text-lg font-semibold">
          {t("invitar")}
        </h2>
        <p className="text-tenue mt-1">{t(conGoogle ? "invitarAyuda" : "invitarSinGoogle")}</p>
        <FormularioAccion
          limpiar
          accion={invitarAsistente}
          textoBoton={t("enviarInvitacion")}
          className="mt-4 space-y-6"
        >
          <Campo requerido id="correo-invitacion" etiqueta={t("correo")}>
            <input
              id="correo-invitacion"
              name="correo"
              type="email"
              required
              className={`${claseControl} max-w-md`}
            />
          </Campo>
          <CasillasPermisos seleccionados={PERMISOS_POR_DEFECTO} prefijo="nueva" />
        </FormularioAccion>
      </section>

      {invitaciones && invitaciones.length > 0 ? (
        <section aria-labelledby="pendientes">
          <h2 id="pendientes" className="text-lg font-semibold">
            {t("pendientes")}
          </h2>
          <ul className="lista mt-4">
            {invitaciones.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-4">
                <div>
                  <p className="font-semibold">{i.correo}</p>
                  <p className="text-tenue text-sm tabular-nums">
                    {t("expira", {
                      fecha: formato.dateTime(new Date(i.expira_en), { dateStyle: "medium" }),
                    })}
                  </p>
                </div>
                <form action={anularInvitacion}>
                  <input type="hidden" name="id" value={i.id} />
                  <button type="submit" className={claseBotonPeligro}>
                    {t("anular")}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
