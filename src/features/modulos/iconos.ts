import {
  CalendarBlankIcon,
  ChartLineUpIcon,
  FlowArrowIcon,
  FolderOpenIcon,
  GearSixIcon,
  HouseIcon,
  SealCheckIcon,
  UsersIcon,
  WalletIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import type { IdModulo } from "./modulos";

/** Icono de cada módulo. La variante "ssr" sirve en servidor y en cliente. */
export const ICONOS_MODULO: Record<IdModulo, Icon> = {
  escritorio: HouseIcon,
  clientes: UsersIcon,
  procesos: FlowArrowIcon,
  expedientes: FolderOpenIcon,
  agenda: CalendarBlankIcon,
  cobros: WalletIcon,
  reportes: ChartLineUpIcon,
  protocolo: SealCheckIcon,
  configuracion: GearSixIcon,
};
