-- Fase 3 — Expedientes, agenda y plazos.

-- ---------------------------------------------------------------------------
-- Días inhábiles extra del despacho (vacaciones colectivas, cierres, traslados de feriados)
-- ---------------------------------------------------------------------------

create table public.dias_inhabiles (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  fecha date not null,
  descripcion text not null default '' check (char_length(descripcion) <= 200),
  unique (despacho_id, fecha)
);

-- ---------------------------------------------------------------------------
-- Numeración interna de expedientes: PREFIJO-AÑO-NNN, consecutivo por año
-- ---------------------------------------------------------------------------

alter table public.despachos
  add column prefijo_expediente text not null default 'EXP'
    check (prefijo_expediente ~ '^[A-Za-z0-9]{1,10}$'),
  add column dias_recordatorio integer not null default 3
    check (dias_recordatorio between 0 and 30);

grant update (prefijo_expediente, dias_recordatorio) on public.despachos to authenticated;

create table public.contadores_expediente (
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  anio integer not null,
  ultimo integer not null default 0,
  primary key (despacho_id, anio)
);
alter table public.contadores_expediente enable row level security;
-- Sin políticas: solo la función security definer lo toca.

create or replace function public.siguiente_numero_expediente(p_despacho_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_anio integer := extract(year from (now() at time zone 'America/Costa_Rica'))::integer;
  v_numero integer;
  v_prefijo text;
begin
  if not public.tiene_permiso(p_despacho_id, 'expedientes') then
    raise exception 'sin permiso' using errcode = '42501';
  end if;
  insert into public.contadores_expediente (despacho_id, anio, ultimo)
  values (p_despacho_id, v_anio, 1)
  on conflict (despacho_id, anio) do update set ultimo = public.contadores_expediente.ultimo + 1
  returning ultimo into v_numero;

  select prefijo_expediente into v_prefijo from public.despachos where id = p_despacho_id;
  return v_prefijo || '-' || v_anio || '-' || lpad(v_numero::text, 3, '0');
end;
$$;

revoke all on function public.siguiente_numero_expediente(uuid) from public, anon;
grant execute on function public.siguiente_numero_expediente(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Expedientes
-- ---------------------------------------------------------------------------

create type public.estado_expediente as enum ('activo', 'suspendido', 'cerrado', 'archivado');

create table public.expedientes (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  numero text not null,
  numero_judicial text check (char_length(numero_judicial) <= 40),
  titulo text not null check (char_length(titulo) between 1 and 300),
  cliente_id uuid not null references public.personas (id) on delete restrict,
  contraparte_id uuid references public.personas (id) on delete set null,
  plantilla_id uuid references public.plantillas_proceso (id) on delete set null,
  area_id uuid references public.areas_practica (id) on delete set null,
  oficina text check (char_length(oficina) <= 200),
  responsable_id uuid references public.perfiles (id) on delete set null,
  estado public.estado_expediente not null default 'activo',
  honorarios_pactados numeric(14, 2) check (honorarios_pactados >= 0),
  campos jsonb not null default '{}' check (jsonb_typeof(campos) = 'object'),
  apertura date not null default (now() at time zone 'America/Costa_Rica')::date,
  cerrado_en date,
  creado_por uuid references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (despacho_id, numero)
);

create index expedientes_despacho_idx on public.expedientes (despacho_id, estado);
create index expedientes_cliente_idx on public.expedientes (cliente_id);

create trigger expedientes_actualizado before update on public.expedientes
  for each row execute function public.tocar_actualizado_en();

-- Copia de las etapas de la plantilla: el expediente no cambia si la plantilla cambia.
create table public.etapas_expediente (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  expediente_id uuid not null references public.expedientes (id) on delete cascade,
  orden integer not null,
  nombre text not null check (char_length(nombre) between 1 and 200),
  descripcion text,
  plazo_dias integer check (plazo_dias between 0 and 3650),
  dias_habiles boolean not null default true,
  tareas jsonb not null default '[]' check (jsonb_typeof(tareas) = 'array'),
  inicio date,
  vencimiento date,
  completada date,
  unique (expediente_id, orden)
);

create index etapas_vencimiento_idx on public.etapas_expediente (despacho_id, vencimiento)
  where completada is null;

-- Bitácora. "interna" marca las notas que nunca verá el futuro portal del cliente.
create table public.actuaciones (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  expediente_id uuid not null references public.expedientes (id) on delete cascade,
  fecha timestamptz not null default now(),
  texto text not null check (char_length(texto) between 1 and 5000),
  interna boolean not null default false,
  autor_id uuid references public.perfiles (id) on delete set null
);

create index actuaciones_expediente_idx on public.actuaciones (expediente_id, fecha desc);

-- ---------------------------------------------------------------------------
-- Agenda
-- ---------------------------------------------------------------------------

create type public.tipo_evento as enum ('audiencia', 'vencimiento', 'cita', 'firma', 'otro');

create table public.eventos (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 200),
  tipo public.tipo_evento not null default 'otro',
  inicio timestamptz not null,
  fin timestamptz not null,
  todo_el_dia boolean not null default false,
  expediente_id uuid references public.expedientes (id) on delete cascade,
  etapa_id uuid references public.etapas_expediente (id) on delete cascade,
  persona_id uuid references public.personas (id) on delete set null,
  lugar text check (char_length(lugar) <= 300),
  notas text check (char_length(notas) <= 5000),
  recordatorio_enviado boolean not null default false,
  google_event_id text,
  creado_por uuid references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  check (fin >= inicio)
);

create index eventos_rango_idx on public.eventos (despacho_id, inicio);
create unique index eventos_por_etapa on public.eventos (etapa_id) where etapa_id is not null;

create trigger eventos_actualizado before update on public.eventos
  for each row execute function public.tocar_actualizado_en();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.dias_inhabiles enable row level security;
alter table public.expedientes enable row level security;
alter table public.etapas_expediente enable row level security;
alter table public.actuaciones enable row level security;
alter table public.eventos enable row level security;

create policy inhabiles_select on public.dias_inhabiles for select to authenticated
  using (public.es_miembro(despacho_id));
create policy inhabiles_escritura on public.dias_inhabiles for all to authenticated
  using (public.es_admin(despacho_id)) with check (public.es_admin(despacho_id));

create policy expedientes_select on public.expedientes for select to authenticated
  using (public.tiene_permiso(despacho_id, 'expedientes') or public.tiene_permiso(despacho_id, 'agenda')
    or public.tiene_permiso(despacho_id, 'cobros'));
create policy expedientes_insert on public.expedientes for insert to authenticated
  with check (public.tiene_permiso(despacho_id, 'expedientes'));
create policy expedientes_update on public.expedientes for update to authenticated
  using (public.tiene_permiso(despacho_id, 'expedientes'))
  with check (public.tiene_permiso(despacho_id, 'expedientes'));
create policy expedientes_delete on public.expedientes for delete to authenticated
  using (public.es_admin(despacho_id));

create policy etapas_select on public.etapas_expediente for select to authenticated
  using (public.tiene_permiso(despacho_id, 'expedientes') or public.tiene_permiso(despacho_id, 'agenda'));
create policy etapas_escritura on public.etapas_expediente for all to authenticated
  using (public.tiene_permiso(despacho_id, 'expedientes'))
  with check (public.tiene_permiso(despacho_id, 'expedientes'));

create policy actuaciones_select on public.actuaciones for select to authenticated
  using (public.tiene_permiso(despacho_id, 'expedientes'));
create policy actuaciones_insert on public.actuaciones for insert to authenticated
  with check (public.tiene_permiso(despacho_id, 'expedientes') and autor_id = (select auth.uid()));
create policy actuaciones_delete on public.actuaciones for delete to authenticated
  using (autor_id = (select auth.uid()) or public.es_admin(despacho_id));

create policy eventos_select on public.eventos for select to authenticated
  using (public.tiene_permiso(despacho_id, 'agenda') or public.tiene_permiso(despacho_id, 'expedientes'));
create policy eventos_escritura on public.eventos for all to authenticated
  using (public.tiene_permiso(despacho_id, 'agenda') or public.tiene_permiso(despacho_id, 'expedientes'))
  with check (public.tiene_permiso(despacho_id, 'agenda') or public.tiene_permiso(despacho_id, 'expedientes'));

-- Los expedientes de otro despacho no se pueden enlazar: se valida que cliente,
-- contraparte y plantilla pertenezcan al mismo despacho.
create or replace function public.validar_expediente()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.personas where id = new.cliente_id and despacho_id = new.despacho_id) then
    raise exception 'cliente de otro despacho' using errcode = '42501';
  end if;
  if new.contraparte_id is not null and not exists (
    select 1 from public.personas where id = new.contraparte_id and despacho_id = new.despacho_id
  ) then
    raise exception 'contraparte de otro despacho' using errcode = '42501';
  end if;
  if new.plantilla_id is not null and not exists (
    select 1 from public.plantillas_proceso where id = new.plantilla_id and despacho_id = new.despacho_id
  ) then
    raise exception 'plantilla de otro despacho' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger expedientes_validar before insert or update on public.expedientes
  for each row execute function public.validar_expediente();

create or replace function public.validar_hijo_expediente()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.expediente_id is not null and not exists (
    select 1 from public.expedientes where id = new.expediente_id and despacho_id = new.despacho_id
  ) then
    raise exception 'expediente de otro despacho' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger etapas_validar before insert or update on public.etapas_expediente
  for each row execute function public.validar_hijo_expediente();
create trigger actuaciones_validar before insert or update on public.actuaciones
  for each row execute function public.validar_hijo_expediente();
create trigger eventos_validar before insert or update on public.eventos
  for each row execute function public.validar_hijo_expediente();
