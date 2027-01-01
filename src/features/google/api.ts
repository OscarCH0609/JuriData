import "server-only";

/**
 * Cliente mínimo de Google OAuth 2.0 y Calendar API v3 con fetch (sin la
 * librería googleapis, que pesa varios MB). Documentación:
 * https://developers.google.com/identity/protocols/oauth2/web-server
 * https://developers.google.com/workspace/calendar/api/v3/reference
 */

// calendar.events: eventos en el calendario principal.
// calendar.app.created: crear y administrar un calendario secundario "JuriData".
export const ALCANCES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.app.created",
  "openid",
  "email",
];

function credenciales() {
  const id = process.env.GOOGLE_CLIENT_ID;
  const secreto = process.env.GOOGLE_CLIENT_SECRET;
  const redireccion = process.env.GOOGLE_CALENDAR_REDIRECT_URI;
  if (!id || !secreto || !redireccion) return null;
  return { id, secreto, redireccion };
}

export function calendarConfigurado() {
  return credenciales() !== null && Boolean(process.env.TOKEN_ENCRYPTION_KEY);
}

export function urlAutorizacion(estado: string, correo?: string) {
  const c = credenciales();
  if (!c) throw new Error("Google Calendar no está configurado.");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: c.id,
    redirect_uri: c.redireccion,
    response_type: "code",
    scope: ALCANCES.join(" "),
    access_type: "offline", // para recibir refresh_token
    prompt: "consent",
    include_granted_scopes: "true",
    state: estado,
    ...(correo ? { login_hint: correo } : {}),
  }).toString();
  return url.toString();
}

export interface Tokens {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  id_token?: string;
  scope: string;
}

async function pedirTokens(cuerpo: Record<string, string>): Promise<Tokens> {
  const c = credenciales();
  if (!c) throw new Error("Google Calendar no está configurado.");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: c.id, client_secret: c.secreto, ...cuerpo }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new ErrorGoogle(r.status, "token");
  return (await r.json()) as Tokens;
}

export function canjearCodigo(codigo: string) {
  const c = credenciales();
  return pedirTokens({
    code: codigo,
    grant_type: "authorization_code",
    redirect_uri: c?.redireccion ?? "",
  });
}

export function refrescar(refreshToken: string) {
  return pedirTokens({ refresh_token: refreshToken, grant_type: "refresh_token" });
}

export async function revocar(token: string) {
  await fetch("https://oauth2.googleapis.com/revoke", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ token }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => undefined);
}

/** Correo de la cuenta de Google, leído del id_token (ya validado por Google en el canje). */
export function correoDelIdToken(idToken?: string): string | null {
  if (!idToken) return null;
  try {
    const carga = JSON.parse(
      Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString("utf8"),
    ) as {
      email?: string;
    };
    return carga.email ?? null;
  } catch {
    return null;
  }
}

export class ErrorGoogle extends Error {
  constructor(
    public estado: number,
    public operacion: string,
  ) {
    super(`Google ${operacion}: HTTP ${estado}`);
  }
}

async function calendario<T>(
  accessToken: string,
  ruta: string,
  opciones: RequestInit = {},
): Promise<T> {
  const r = await fetch(`https://www.googleapis.com/calendar/v3${ruta}`, {
    ...opciones,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...opciones.headers,
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (r.status === 204) return undefined as T;
  if (!r.ok) throw new ErrorGoogle(r.status, ruta.split("?")[0] ?? ruta);
  return (await r.json()) as T;
}

export interface EventoGoogle {
  id: string;
  status?: "confirmed" | "tentative" | "cancelled";
  summary?: string;
  description?: string;
  location?: string;
  start?: { date?: string; dateTime?: string };
  end?: { date?: string; dateTime?: string };
  updated?: string;
  extendedProperties?: { private?: Record<string, string> };
}

export function crearCalendario(token: string, nombre: string) {
  return calendario<{ id: string }>(token, "/calendars", {
    method: "POST",
    body: JSON.stringify({ summary: nombre, timeZone: "America/Costa_Rica" }),
  });
}

export function insertarEvento(token: string, calendarioId: string, evento: Partial<EventoGoogle>) {
  return calendario<EventoGoogle>(token, `/calendars/${encodeURIComponent(calendarioId)}/events`, {
    method: "POST",
    body: JSON.stringify(evento),
  });
}

export function actualizarEvento(
  token: string,
  calendarioId: string,
  id: string,
  evento: Partial<EventoGoogle>,
) {
  return calendario<EventoGoogle>(
    token,
    `/calendars/${encodeURIComponent(calendarioId)}/events/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(evento) },
  );
}

export function borrarEvento(token: string, calendarioId: string, id: string) {
  return calendario<void>(
    token,
    `/calendars/${encodeURIComponent(calendarioId)}/events/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    },
  );
}

/**
 * Cambios desde la última sincronización (syncToken). La primera vez trae los
 * eventos desde hace 30 días. Si Google responde 410, el token venció y hay que
 * empezar de nuevo sin él.
 */
export async function listarCambios(token: string, calendarioId: string, syncToken: string | null) {
  const eventos: EventoGoogle[] = [];
  let pagina: string | undefined;
  let siguienteSync: string | undefined;
  do {
    const params = new URLSearchParams({
      maxResults: "250",
      singleEvents: "true",
      showDeleted: "true",
    });
    if (syncToken) params.set("syncToken", syncToken);
    else params.set("timeMin", new Date(Date.now() - 30 * 86_400_000).toISOString());
    if (pagina) params.set("pageToken", pagina);
    const r = await calendario<{
      items?: EventoGoogle[];
      nextPageToken?: string;
      nextSyncToken?: string;
    }>(token, `/calendars/${encodeURIComponent(calendarioId)}/events?${params}`);
    eventos.push(...(r.items ?? []));
    pagina = r.nextPageToken;
    siguienteSync = r.nextSyncToken ?? siguienteSync;
  } while (pagina && eventos.length < 2500);
  return { eventos, syncToken: siguienteSync ?? null };
}
