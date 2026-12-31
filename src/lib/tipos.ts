// Tipos de las filas de la base de datos que usa la app.
// Cuando Supabase local esté disponible, se reemplazan por los generados con
// `npm run db:tipos` (supabase gen types).

export type Rol = "abogado" | "asistente" | "cliente";

export interface Perfil {
  id: string;
  nombre: string;
  correo: string;
  avatar_url: string | null;
  idioma: "es" | "en";
  formato_hora: "12h" | "24h";
  carne_abogado: string | null;
  es_notario: boolean;
}

export interface Despacho {
  id: string;
  nombre: string;
  cedula_juridica: string | null;
  direccion: string | null;
  telefono: string | null;
  correo: string | null;
  logo_url: string | null;
  idioma: "es" | "en";
  prefijo_expediente: string;
  dias_recordatorio: number;
  tasa_iva: number;
}

export interface Membresia {
  id: string;
  despacho_id: string;
  usuario_id: string;
  rol: Rol;
  es_admin: boolean;
  permisos: string[];
  activo: boolean;
}

export interface Invitacion {
  id: string;
  despacho_id: string;
  correo: string;
  rol: Rol;
  permisos: string[];
  aceptada_en: string | null;
  creado_en: string;
  expira_en: string;
}
