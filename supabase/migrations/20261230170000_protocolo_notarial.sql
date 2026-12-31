-- Fase 6 — Protocolo notarial.
--
-- El protocolo es del notario (no del despacho): cada tomo y cada escritura
-- llevan notario_id. La numeración de escrituras es consecutiva dentro de cada
-- tomo y sin saltos; una escritura nunca se borra, se marca "no pasó".

create type public.estado_escritura as enum ('autorizada', 'no_paso');

create table public.tomos_protocolo (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  notario_id uuid not null references public.perfiles (id) on delete restrict,
  numero integer not null check (numero > 0),
  fecha_apertura date not null,
  total_folios integer not null default 150 check (total_folios between 1 and 1000),
  cerrado_en date,
  notas text check (char_length(notas) <= 1000),
  creado_en timestamptz not null default now(),
  unique (notario_id, numero)
);

create table public.escrituras (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  notario_id uuid not null references public.perfiles (id) on delete restrict,
  tomo_id uuid not null references public.tomos_protocolo (id) on delete restrict,
  numero integer not null check (numero > 0),
  fecha date not null,
  hora time,
  folio_inicio integer not null check (folio_inicio > 0),
  folio_fin integer not null,
  acto text not null check (char_length(acto) between 1 and 300),
  otorgantes text not null check (char_length(otorgantes) between 1 and 2000),
  cliente_id uuid references public.personas (id) on delete set null,
  expediente_id uuid references public.expedientes (id) on delete set null,
  moneda public.moneda not null default 'CRC',
  cuantia numeric(14,2) check (cuantia >= 0),
  honorarios numeric(14,2) check (honorarios >= 0),
  timbres numeric(14,2) check (timbres >= 0),
  estado public.estado_escritura not null default 'autorizada',
  notas text check (char_length(notas) <= 2000),
  creado_en timestamptz not null default now(),
  unique (tomo_id, numero),
  check (folio_fin >= folio_inicio)
);
create index escrituras_fecha_idx on public.escrituras (notario_id, fecha);

-- Índices quincenales presentados ante el Archivo Nacional (plataforma INDEX).
create table public.indices_notariales (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  notario_id uuid not null references public.perfiles (id) on delete cascade,
  anio integer not null check (anio between 2000 and 2100),
  mes integer not null check (mes between 1 and 12),
  quincena integer not null check (quincena in (1, 2)),
  presentado_en timestamptz not null default now(),
  comprobante text check (char_length(comprobante) <= 100),
  unique (notario_id, anio, mes, quincena)
);

-- ── Reglas del protocolo ────────────────────────────────────────────────────
create or replace function public.validar_escritura()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tomo public.tomos_protocolo;
  v_ultima public.escrituras;
begin
  select * into v_tomo from public.tomos_protocolo where id = new.tomo_id;
  if v_tomo.id is null or v_tomo.despacho_id <> new.despacho_id or v_tomo.notario_id <> new.notario_id then
    raise exception 'el tomo no corresponde' using errcode = '42501';
  end if;

  if tg_op = 'INSERT' then
    if v_tomo.cerrado_en is not null then
      raise exception 'el tomo está cerrado' using errcode = 'P0001';
    end if;
    -- Bloquea el tomo para que dos inserciones simultáneas no tomen el mismo número.
    perform 1 from public.tomos_protocolo where id = new.tomo_id for update;
    select * into v_ultima from public.escrituras
      where tomo_id = new.tomo_id order by numero desc limit 1;
    if new.numero <> coalesce(v_ultima.numero, 0) + 1 then
      raise exception 'numeración sin consecutivo: se esperaba %', coalesce(v_ultima.numero, 0) + 1
        using errcode = 'P0001';
    end if;
    -- Una escritura puede empezar en el mismo folio donde terminó la anterior.
    if v_ultima.id is not null and new.folio_inicio < v_ultima.folio_fin then
      raise exception 'el folio inicial es anterior al de la escritura previa' using errcode = 'P0001';
    end if;
    if v_ultima.id is not null and new.fecha < v_ultima.fecha then
      raise exception 'la fecha es anterior a la de la escritura previa' using errcode = 'P0001';
    end if;
  else
    -- El número, el tomo y el notario no cambian una vez asentada.
    if new.numero <> old.numero or new.tomo_id <> old.tomo_id or new.notario_id <> old.notario_id then
      raise exception 'no se puede renumerar una escritura' using errcode = 'P0001';
    end if;
  end if;

  if new.folio_fin > v_tomo.total_folios then
    raise exception 'el folio excede el tomo' using errcode = 'P0001';
  end if;
  if new.cliente_id is not null and not exists (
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

create trigger escrituras_validar before insert or update on public.escrituras
  for each row execute function public.validar_escritura();

-- Solo puede tener protocolo quien es miembro del despacho y figura como notario.
create or replace function public.validar_notario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.miembros_despacho m
    join public.perfiles p on p.id = m.usuario_id
    where m.despacho_id = new.despacho_id and m.usuario_id = new.notario_id and m.activo and p.es_notario
  ) then
    raise exception 'la persona no es notaria de este despacho' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger tomos_validar before insert or update on public.tomos_protocolo
  for each row execute function public.validar_notario();
create trigger indices_validar before insert or update on public.indices_notariales
  for each row execute function public.validar_notario();

-- ── RLS ─────────────────────────────────────────────────────────────────────
alter table public.tomos_protocolo enable row level security;
alter table public.escrituras enable row level security;
alter table public.indices_notariales enable row level security;

create policy tomos_select on public.tomos_protocolo for select to authenticated
  using (public.tiene_permiso(despacho_id, 'protocolo'));
create policy tomos_insert on public.tomos_protocolo for insert to authenticated
  with check (public.tiene_permiso(despacho_id, 'protocolo'));
create policy tomos_update on public.tomos_protocolo for update to authenticated
  using (public.tiene_permiso(despacho_id, 'protocolo'))
  with check (public.tiene_permiso(despacho_id, 'protocolo'));

-- Sin política de DELETE: las escrituras y los tomos no se borran.
create policy escrituras_select on public.escrituras for select to authenticated
  using (public.tiene_permiso(despacho_id, 'protocolo'));
create policy escrituras_insert on public.escrituras for insert to authenticated
  with check (public.tiene_permiso(despacho_id, 'protocolo'));
create policy escrituras_update on public.escrituras for update to authenticated
  using (public.tiene_permiso(despacho_id, 'protocolo'))
  with check (public.tiene_permiso(despacho_id, 'protocolo'));

create policy indices_todo on public.indices_notariales for all to authenticated
  using (public.tiene_permiso(despacho_id, 'protocolo'))
  with check (public.tiene_permiso(despacho_id, 'protocolo'));

grant select, insert, update on public.tomos_protocolo, public.escrituras to authenticated;
grant select, insert, update, delete on public.indices_notariales to authenticated;
revoke delete on public.tomos_protocolo, public.escrituras from authenticated;

-- ── Latido para el workflow que evita la pausa del plan gratuito ───────────
-- No lee ninguna tabla ni devuelve datos: solo confirma que la base responde.
create or replace function public.latido()
returns timestamptz
language sql
stable
set search_path = ''
as $$ select now() $$;

revoke all on function public.latido() from public;
grant execute on function public.latido() to anon, authenticated;
