import type { Fecha } from "@/lib/plazos";

export type EstadoExpediente = "activo" | "suspendido" | "cerrado" | "archivado";
export const ESTADOS_EXPEDIENTE: EstadoExpediente[] = [
  "activo",
  "suspendido",
  "cerrado",
  "archivado",
];

export interface Tarea {
  texto: string;
  hecha: boolean;
}

export interface EtapaExpediente {
  id: string;
  orden: number;
  nombre: string;
  descripcion: string | null;
  plazo_dias: number | null;
  dias_habiles: boolean;
  tareas: Tarea[];
  inicio: Fecha | null;
  vencimiento: Fecha | null;
  completada: Fecha | null;
}

export interface Expediente {
  id: string;
  despacho_id: string;
  numero: string;
  numero_judicial: string | null;
  titulo: string;
  cliente_id: string;
  contraparte_id: string | null;
  plantilla_id: string | null;
  area_id: string | null;
  oficina: string | null;
  responsable_id: string | null;
  estado: EstadoExpediente;
  honorarios_pactados: number | null;
  campos: Record<string, string>;
  apertura: Fecha;
  cerrado_en: Fecha | null;
}
