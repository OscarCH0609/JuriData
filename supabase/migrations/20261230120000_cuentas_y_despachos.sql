-- Fase 1 — Cuentas con Google, despacho, equipo y configuración.
--
-- Modelo multi-despacho (multi-tenant): cada tabla de negocio lleva despacho_id y
-- toda política RLS se apoya en los helpers es_miembro() / es_admin() / tiene_permiso().
-- Las funciones security definer fijan search_path = '' para que nadie pueda
-- secuestrarlas creando objetos con el mismo nombre en otro esquema.

create extension if not exists citext with schema extensions;

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------

-- 'cliente' queda previsto para el portal del cliente (después de 1.0).
create type public.rol_miembro as enum ('abogado', 'asistente', 'cliente');

-- ---------------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------------

create or replace function public.tocar_actualizado_en()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------

create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null default '' check (char_length(nombre) <= 200),
  correo extensions.citext not null,
  avatar_url text,
  idioma text not null default 'es' check (idioma in ('es', 'en')),
  formato_hora text not null default '12h' check (formato_hora in ('12h', '24h')),
  carne_abogado text check (char_length(carne_abogado) <= 20),
  es_notario boolean not null default false,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.despachos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 200),
  cedula_juridica text check (char_length(cedula_juridica) <= 20),
  direccion text check (char_length(direccion) <= 500),
  telefono text check (char_length(telefono) <= 30),
  correo extensions.citext,
  logo_url text,
  idioma text not null default 'es' check (idioma in ('es', 'en')),
  creado_por uuid references auth.users (id) on delete set null,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.miembros_despacho (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  -- Referencia a perfiles (no a auth.users) para poder unir los datos del perfil en las consultas.
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  rol public.rol_miembro not null,
  es_admin boolean not null default false,
  -- Módulos a los que tiene acceso (los administradores ven todo).
  permisos text[] not null default array['escritorio', 'clientes', 'expedientes', 'agenda', 'cobros'],
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (despacho_id, usuario_id)
);

create index miembros_despacho_usuario_idx on public.miembros_despacho (usuario_id);

create table public.invitaciones (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  correo extensions.citext not null,
  rol public.rol_miembro not null default 'asistente' check (rol <> 'cliente'),
  permisos text[] not null default array['escritorio', 'clientes', 'expedientes', 'agenda', 'cobros'],
  invitado_por uuid references auth.users (id) on delete set null,
  aceptada_en timestamptz,
  creado_en timestamptz not null default now(),
  expira_en timestamptz not null default now() + interval '30 days'
);

-- Una sola invitación pendiente por correo y despacho.
create unique index invitaciones_pendiente_unica
  on public.invitaciones (despacho_id, correo)
  where aceptada_en is null;

create trigger perfiles_actualizado before update on public.perfiles
  for each row execute function public.tocar_actualizado_en();
create trigger despachos_actualizado before update on public.despachos
  for each row execute function public.tocar_actualizado_en();
create trigger miembros_actualizado before update on public.miembros_despacho
  for each row execute function public.tocar_actualizado_en();

-- ---------------------------------------------------------------------------
-- Helpers de autorización (usados por todas las políticas RLS)
-- ---------------------------------------------------------------------------

create or replace function public.es_miembro(p_despacho_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.miembros_despacho m
    where m.despacho_id = p_despacho_id
      and m.usuario_id = (select auth.uid())
      and m.activo
      and m.rol in ('abogado', 'asistente')
  );
$$;

create or replace function public.es_admin(p_despacho_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.miembros_despacho m
    where m.despacho_id = p_despacho_id
      and m.usuario_id = (select auth.uid())
      and m.activo
      and m.es_admin
  );
$$;

create or replace function public.tiene_permiso(p_despacho_id uuid, p_modulo text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.miembros_despacho m
    where m.despacho_id = p_despacho_id
      and m.usuario_id = (select auth.uid())
      and m.activo
      and m.rol in ('abogado', 'asistente')
      and (m.es_admin or p_modulo = any (m.permisos))
  );
$$;

-- ---------------------------------------------------------------------------
-- Registro: perfil automático y unión por invitación
-- ---------------------------------------------------------------------------

-- Acepta las invitaciones pendientes cuyo correo coincide con el del usuario.
create or replace function public.aceptar_invitaciones_pendientes()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_correo extensions.citext;
  v_total integer := 0;
  v_inv record;
begin
  select u.email into v_correo from auth.users u where u.id = (select auth.uid());
  if v_correo is null then
    return 0;
  end if;

  for v_inv in
    select * from public.invitaciones i
    where i.correo = v_correo and i.aceptada_en is null and i.expira_en > now()
  loop
    insert into public.miembros_despacho (despacho_id, usuario_id, rol, es_admin, permisos)
    values (v_inv.despacho_id, (select auth.uid()), v_inv.rol, false, v_inv.permisos)
    on conflict (despacho_id, usuario_id) do update
      set activo = true, rol = excluded.rol, permisos = excluded.permisos;

    update public.invitaciones set aceptada_en = now() where id = v_inv.id;
    v_total := v_total + 1;
  end loop;

  return v_total;
end;
$$;

-- Trigger en auth.users: crea el perfil con los datos que manda Google.
create or replace function public.crear_perfil_nuevo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_idioma text := coalesce(new.raw_user_meta_data ->> 'idioma', 'es');
begin
  if v_idioma not in ('es', 'en') then
    v_idioma := 'es';
  end if;

  insert into public.perfiles (id, nombre, correo, avatar_url, idioma)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 200),
    coalesce(new.email, ''),
    new.raw_user_meta_data ->> 'avatar_url',
    v_idioma
  );

  -- Unión automática a los despachos que lo invitaron.
  insert into public.miembros_despacho (despacho_id, usuario_id, rol, es_admin, permisos)
  select i.despacho_id, new.id, i.rol, false, i.permisos
  from public.invitaciones i
  where i.correo = new.email and i.aceptada_en is null and i.expira_en > now()
  on conflict (despacho_id, usuario_id) do nothing;

  update public.invitaciones
  set aceptada_en = now()
  where correo = new.email and aceptada_en is null and expira_en > now();

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.crear_perfil_nuevo_usuario();

-- ---------------------------------------------------------------------------
-- RPC: crear el despacho desde el asistente de bienvenida
-- ---------------------------------------------------------------------------

-- Las plantillas de ejemplo se siembran a partir de la fase 2 (esta función se
-- redefine allí). Todo ocurre en una sola transacción.
create or replace function public.crear_despacho(p_nombre text, p_idioma text default 'es')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario uuid := (select auth.uid());
  v_despacho uuid;
begin
  if v_usuario is null then
    raise exception 'no autenticado' using errcode = '42501';
  end if;
  if p_nombre is null or char_length(trim(p_nombre)) < 2 then
    raise exception 'nombre inválido' using errcode = '22023';
  end if;
  if p_idioma not in ('es', 'en') then
    p_idioma := 'es';
  end if;

  insert into public.despachos (nombre, idioma, creado_por)
  values (trim(p_nombre), p_idioma, v_usuario)
  returning id into v_despacho;

  insert into public.miembros_despacho (despacho_id, usuario_id, rol, es_admin, permisos)
  values (v_despacho, v_usuario, 'abogado', true, array[]::text[]);

  return v_despacho;
end;
$$;

revoke all on function public.crear_despacho(text, text) from public, anon;
grant execute on function public.crear_despacho(text, text) to authenticated;
revoke all on function public.aceptar_invitaciones_pendientes() from public, anon;
grant execute on function public.aceptar_invitaciones_pendientes() to authenticated;
revoke all on function public.crear_perfil_nuevo_usuario() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.perfiles enable row level security;
alter table public.despachos enable row level security;
alter table public.miembros_despacho enable row level security;
alter table public.invitaciones enable row level security;

-- Perfiles: cada quien ve el suyo y el de sus compañeros de despacho.
create policy perfiles_select on public.perfiles for select to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1 from public.miembros_despacho yo
      join public.miembros_despacho otro on otro.despacho_id = yo.despacho_id
      where yo.usuario_id = (select auth.uid()) and yo.activo and otro.usuario_id = perfiles.id
    )
  );
create policy perfiles_update on public.perfiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Despachos: los miembros leen; solo el administrador edita. Se crean por RPC.
create policy despachos_select on public.despachos for select to authenticated
  using (public.es_miembro(id));
create policy despachos_update on public.despachos for update to authenticated
  using (public.es_admin(id))
  with check (public.es_admin(id));

-- Miembros: se ven entre sí; el administrador gestiona a los demás (no a sí mismo,
-- para que un despacho nunca se quede sin administrador por accidente).
create policy miembros_select on public.miembros_despacho for select to authenticated
  using (usuario_id = (select auth.uid()) or public.es_miembro(despacho_id));
create policy miembros_update on public.miembros_despacho for update to authenticated
  using (public.es_admin(despacho_id) and usuario_id <> (select auth.uid()))
  with check (public.es_admin(despacho_id) and usuario_id <> (select auth.uid()) and rol <> 'cliente');
create policy miembros_delete on public.miembros_despacho for delete to authenticated
  using (public.es_admin(despacho_id) and usuario_id <> (select auth.uid()));

-- Invitaciones: solo el administrador.
create policy invitaciones_select on public.invitaciones for select to authenticated
  using (public.es_admin(despacho_id));
create policy invitaciones_insert on public.invitaciones for insert to authenticated
  with check (public.es_admin(despacho_id) and invitado_por = (select auth.uid()));
create policy invitaciones_delete on public.invitaciones for delete to authenticated
  using (public.es_admin(despacho_id));

-- Columnas que el usuario no debe poder cambiar por su cuenta.
revoke update on public.perfiles from authenticated;
grant update (nombre, avatar_url, idioma, formato_hora, carne_abogado, es_notario)
  on public.perfiles to authenticated;
revoke update on public.miembros_despacho from authenticated;
grant update (rol, permisos, activo) on public.miembros_despacho to authenticated;
revoke update on public.despachos from authenticated;
grant update (nombre, cedula_juridica, direccion, telefono, correo, logo_url, idioma)
  on public.despachos to authenticated;
