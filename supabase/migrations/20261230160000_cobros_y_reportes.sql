-- Fase 5 — Honorarios, pagos y reportes de apoyo para Hacienda.
--
-- Todos los montos son numeric(14,2): nunca float, para no perder céntimos.
-- El IVA se guarda por cargo (tasa y monto) porque la tasa puede cambiar por
-- ley y los cargos viejos deben conservar la tasa con la que se emitieron.

-- ── Configuración del despacho ──────────────────────────────────────────────
alter table public.despachos
  add column tasa_iva numeric(5,2) not null default 13 check (tasa_iva between 0 and 100);
grant update (tasa_iva) on public.despachos to authenticated;

-- Idioma del cliente: el estado de cuenta sale en su idioma.
alter table public.personas
  add column idioma text not null default 'es' check (idioma in ('es', 'en'));

create type public.moneda as enum ('CRC', 'USD');
create type public.tipo_cargo as enum ('honorario', 'gasto');
create type public.metodo_pago as enum ('sinpe', 'transferencia', 'efectivo', 'tarjeta', 'otro');
create type public.tipo_acuerdo as enum ('fijo', 'por_etapa', 'cuota_litis');

-- ── Cargos al cliente ───────────────────────────────────────────────────────
create table public.cargos (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  cliente_id uuid not null references public.personas (id) on delete restrict,
  expediente_id uuid references public.expedientes (id) on delete set null,
  tipo public.tipo_cargo not null,
  fecha date not null default (now() at time zone 'America/Costa_Rica')::date,
  descripcion text not null check (char_length(descripcion) between 1 and 300),
  moneda public.moneda not null default 'CRC',
  monto numeric(14,2) not null check (monto > 0),
  -- Los gastos reembolsables no llevan IVA del despacho (tasa 0).
  tasa_iva numeric(5,2) not null default 0 check (tasa_iva between 0 and 100),
  iva numeric(14,2) generated always as (round(monto * tasa_iva / 100, 2)) stored,
  total numeric(14,2) generated always as (monto + round(monto * tasa_iva / 100, 2)) stored,
  creado_por uuid references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now()
);
create index cargos_cliente_idx on public.cargos (despacho_id, cliente_id, fecha);

-- ── Pagos recibidos (abonos parciales permitidos) ───────────────────────────
create table public.pagos (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  cliente_id uuid not null references public.personas (id) on delete restrict,
  expediente_id uuid references public.expedientes (id) on delete set null,
  fecha date not null default (now() at time zone 'America/Costa_Rica')::date,
  moneda public.moneda not null default 'CRC',
  monto numeric(14,2) not null check (monto > 0),
  metodo public.metodo_pago not null,
  referencia text check (char_length(referencia) <= 100),
  notas text check (char_length(notas) <= 1000),
  creado_por uuid references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now()
);
create index pagos_cliente_idx on public.pagos (despacho_id, cliente_id, fecha);

-- ── Acuerdo de honorarios de un expediente ──────────────────────────────────
create table public.acuerdos_honorarios (
  expediente_id uuid primary key references public.expedientes (id) on delete cascade,
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  tipo public.tipo_acuerdo not null,
  moneda public.moneda not null default 'CRC',
  monto numeric(14,2) check (monto >= 0),
  porcentaje numeric(5,2) check (porcentaje between 0 and 100),
  notas text check (char_length(notas) <= 2000),
  actualizado_en timestamptz not null default now(),
  check (
    (tipo = 'cuota_litis' and porcentaje is not null)
    or (tipo <> 'cuota_litis' and monto is not null)
  )
);

-- ── Gastos del despacho (IVA soportado, para los reportes) ──────────────────
create table public.gastos_despacho (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  fecha date not null,
  proveedor text not null check (char_length(proveedor) between 1 and 200),
  descripcion text check (char_length(descripcion) <= 300),
  categoria text not null default 'general' check (char_length(categoria) <= 60),
  moneda public.moneda not null default 'CRC',
  monto numeric(14,2) not null check (monto >= 0), -- base sin IVA
  iva numeric(14,2) not null default 0 check (iva >= 0),
  numero_comprobante text check (char_length(numero_comprobante) <= 60),
  creado_en timestamptz not null default now()
);
create index gastos_despacho_fecha_idx on public.gastos_despacho (despacho_id, fecha);

-- ── Tablas de tarifas (honorarios y timbres), configurables ────────────────
-- Cada tramo: { "desde": 0, "hasta": 1000000 | null, "porcentaje": 1.5, "fijo": 0 }.
-- Ningún arancel queda fijo en el código: cada despacho carga los vigentes.
create table public.tablas_tarifas (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 120),
  tipo text not null check (tipo in ('honorarios', 'timbres')),
  tramos jsonb not null default '[]'::jsonb check (jsonb_typeof(tramos) = 'array'),
  minimo numeric(14,2) not null default 0,
  notas text check (char_length(notas) <= 1000),
  activa boolean not null default true,
  creado_en timestamptz not null default now()
);

-- ── Validación: nada se enlaza con registros de otro despacho ──────────────
create or replace function public.validar_cobro()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.personas where id = new.cliente_id and despacho_id = new.despacho_id
  ) then
    raise exception 'cliente de otro despacho' using errcode = '42501';
  end if;
  if new.expediente_id is not null and not exists (
    select 1 from public.expedientes where id = new.expediente_id and despacho_id = new.despacho_id
  ) then
    raise exception 'expediente de otro despacho' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger cargos_validar before insert or update on public.cargos
  for each row execute function public.validar_cobro();
create trigger pagos_validar before insert or update on public.pagos
  for each row execute function public.validar_cobro();
create trigger acuerdos_validar before insert or update on public.acuerdos_honorarios
  for each row execute function public.validar_hijo_expediente();

-- ── Saldos por cliente y moneda (respeta el RLS de quien consulta) ─────────
create view public.saldos_clientes
with (security_invoker = true) as
select
  despacho_id,
  cliente_id,
  moneda,
  sum(cargado) as cargado,
  sum(pagado) as pagado,
  sum(cargado) - sum(pagado) as saldo
from (
  select despacho_id, cliente_id, moneda, total as cargado, 0::numeric as pagado from public.cargos
  union all
  select despacho_id, cliente_id, moneda, 0, monto from public.pagos
) movimientos
group by despacho_id, cliente_id, moneda;

-- ── RLS ─────────────────────────────────────────────────────────────────────
alter table public.cargos enable row level security;
alter table public.pagos enable row level security;
alter table public.acuerdos_honorarios enable row level security;
alter table public.gastos_despacho enable row level security;
alter table public.tablas_tarifas enable row level security;

-- Cargos, pagos y acuerdos: módulo "cobros".
create policy cargos_todo on public.cargos for all to authenticated
  using (public.tiene_permiso(despacho_id, 'cobros'))
  with check (public.tiene_permiso(despacho_id, 'cobros'));
create policy pagos_todo on public.pagos for all to authenticated
  using (public.tiene_permiso(despacho_id, 'cobros'))
  with check (public.tiene_permiso(despacho_id, 'cobros'));
create policy acuerdos_todo on public.acuerdos_honorarios for all to authenticated
  using (public.tiene_permiso(despacho_id, 'cobros'))
  with check (public.tiene_permiso(despacho_id, 'cobros'));

-- Gastos del despacho: módulo "reportes" (los asistentes no lo tienen por defecto).
create policy gastos_todo on public.gastos_despacho for all to authenticated
  using (public.tiene_permiso(despacho_id, 'reportes'))
  with check (public.tiene_permiso(despacho_id, 'reportes'));

-- Tarifas: las usa quien cobra; solo el administrador las cambia.
create policy tarifas_select on public.tablas_tarifas for select to authenticated
  using (public.tiene_permiso(despacho_id, 'cobros'));
create policy tarifas_admin on public.tablas_tarifas for all to authenticated
  using (public.es_admin(despacho_id))
  with check (public.es_admin(despacho_id));

grant select, insert, update, delete on public.cargos, public.pagos, public.acuerdos_honorarios,
  public.gastos_despacho, public.tablas_tarifas to authenticated;
grant select on public.saldos_clientes to authenticated;
