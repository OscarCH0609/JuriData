-- Número de expediente digitado por el usuario, estado civil y fotos del cliente.

-- ---------------------------------------------------------------------------
-- Número de expediente
-- ---------------------------------------------------------------------------

-- El número ya no lo asigna la app: lo escribe la persona. «exp-1 » y «EXP-1»
-- son el mismo número, así que la unicidad ignora mayúsculas y espacios.
alter table public.expedientes
  add column numero_normalizado text
    generated always as (upper(regexp_replace(numero, '\s+', '', 'g'))) stored,
  add constraint expedientes_numero_valido check (char_length(btrim(numero)) between 1 and 40);

create unique index expedientes_numero_normalizado_unico
  on public.expedientes (despacho_id, numero_normalizado);

-- ---------------------------------------------------------------------------
-- Estado civil (solo personas físicas)
-- ---------------------------------------------------------------------------

create type public.estado_civil as enum
  ('soltero', 'casado', 'union_de_hecho', 'separado', 'divorciado', 'viudo');

alter table public.personas
  add column estado_civil public.estado_civil,
  add constraint personas_estado_civil_fisica check (estado_civil is null or tipo = 'fisica');

-- ---------------------------------------------------------------------------
-- Fotos del cliente (por ejemplo, la cédula)
-- ---------------------------------------------------------------------------

-- Privado: las fotos solo se ven con un enlace firmado que vence a los minutos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-clientes', 'fotos-clientes', false, 5242880, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

/*
 * Ruta de cada foto: <despacho_id>/<persona_id>/<tipo>-<uuid>.jpg
 * Pide el permiso «clientes» en ese despacho. Al subir, además, que la persona
 * sea de ese despacho; al borrar no, para poder limpiar las de alguien eliminado.
 */
create or replace function public.acceso_foto_cliente(p_ruta text, p_subir boolean)
returns boolean
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_uuid constant text := '[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}';
  v_partes text[] := string_to_array(p_ruta, '/');
begin
  if p_ruta is null
    or p_ruta !~ ('^' || v_uuid || '/' || v_uuid || '/(frente|dorso|otra)-' || v_uuid || '\.jpg$')
  then
    return false;
  end if;
  if not public.tiene_permiso(v_partes[1]::uuid, 'clientes') then
    return false;
  end if;
  return not p_subir or exists (
    select 1 from public.personas
    where id = v_partes[2]::uuid and despacho_id = v_partes[1]::uuid
  );
end;
$$;

revoke all on function public.acceso_foto_cliente(text, boolean) from public, anon;
grant execute on function public.acceso_foto_cliente(text, boolean) to authenticated;

create policy fotos_clientes_select on storage.objects for select to authenticated
  using (bucket_id = 'fotos-clientes' and public.acceso_foto_cliente(name, false));
create policy fotos_clientes_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos-clientes' and public.acceso_foto_cliente(name, true));
create policy fotos_clientes_delete on storage.objects for delete to authenticated
  using (bucket_id = 'fotos-clientes' and public.acceso_foto_cliente(name, false));
