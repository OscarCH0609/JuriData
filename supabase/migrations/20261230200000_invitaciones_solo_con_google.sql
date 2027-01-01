-- El registro con correo y contraseña ya no exige confirmar el correo (decisión
-- del 30 de diciembre de 2026: el correo de Supabase daba demasiados errores).
-- Sin confirmación, Supabase marca el correo como confirmado al registrarse, así
-- que cualquiera podría crear una cuenta con el correo de una persona invitada y
-- entrar a su despacho. Por eso las invitaciones solo se aceptan cuando la cuenta
-- tiene una identidad de Google con ese mismo correo: Google sí comprueba que la
-- persona es dueña del correo. Las personas invitadas deben ingresar con Google.

create or replace function public.correo_verificado_por_google(p_usuario uuid)
returns extensions.citext
language sql
stable
security definer
set search_path = ''
as $$
  select u.email::extensions.citext
  from auth.users u
  join auth.identities i on i.user_id = u.id and i.provider = 'google'
  where u.id = p_usuario
    and lower(i.identity_data ->> 'email') = lower(u.email)
    and coalesce((i.identity_data ->> 'email_verified')::boolean, false)
  limit 1;
$$;

revoke all on function public.correo_verificado_por_google(uuid) from public, anon, authenticated;

create or replace function public.aceptar_invitaciones_pendientes()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_correo extensions.citext := public.correo_verificado_por_google((select auth.uid()));
  v_total integer := 0;
  v_inv record;
begin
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

-- El trigger de alta ya no acepta invitaciones: la identidad de Google se crea
-- después de la fila de auth.users, así que se aceptan en el callback de Google
-- con aceptar_invitaciones_pendientes().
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

  return new;
end;
$$;

revoke all on function public.aceptar_invitaciones_pendientes() from public, anon;
grant execute on function public.aceptar_invitaciones_pendientes() to authenticated;
revoke all on function public.crear_perfil_nuevo_usuario() from public, anon, authenticated;
