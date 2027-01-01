-- Fase 4 — Sincronización con Google Calendar.
--
-- Los tokens de Google se guardan CIFRADOS (AES-256-GCM con TOKEN_ENCRYPTION_KEY,
-- que solo conoce el servidor) y además ningún usuario puede leer esas columnas:
-- solo el servidor con la service_role key.

create table public.integraciones_google (
  usuario_id uuid primary key references public.perfiles (id) on delete cascade,
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  correo_google text,
  calendario_id text not null default 'primary',
  calendario_dedicado boolean not null default false,
  refresh_token_cifrado text not null,
  access_token_cifrado text,
  expira_en timestamptz,
  sync_token text,
  ultima_sincronizacion timestamptz,
  ultimo_error text check (char_length(ultimo_error) <= 200),
  conectado_en timestamptz not null default now()
);

alter table public.integraciones_google enable row level security;

-- Cada usuario ve el estado de su propia conexión (sin tokens).
create policy integraciones_select on public.integraciones_google for select to authenticated
  using (usuario_id = (select auth.uid()));

revoke all on public.integraciones_google from anon, authenticated;
grant select (usuario_id, despacho_id, correo_google, calendario_id, calendario_dedicado,
  ultima_sincronizacion, ultimo_error, conectado_en)
  on public.integraciones_google to authenticated;

-- Eventos que vienen de Google: se marca el origen para no reenviarlos en bucle.
alter table public.eventos
  add column origen text not null default 'juridata' check (origen in ('juridata', 'google')),
  add column google_actualizado timestamptz;

create unique index eventos_google_unico on public.eventos (despacho_id, google_event_id)
  where google_event_id is not null;
