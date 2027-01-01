-- Con el registro por correo y contraseña, alguien podría crear una cuenta con
-- el correo de una persona invitada antes de que ella lo haga. Supabase no le da
-- sesión hasta que confirme el correo, pero el trigger de registro aceptaba la
-- invitación en el mismo momento del alta. Ahora las invitaciones solo se
-- aceptan para correos confirmados. Google entrega el correo ya confirmado; las
-- cuentas con contraseña las aceptan al ingresar por primera vez, con
-- aceptar_invitaciones_pendientes().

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
  select u.email into v_correo
  from auth.users u
  where u.id = (select auth.uid()) and u.email_confirmed_at is not null;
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

  -- Unión automática solo si el correo ya viene confirmado (Google).
  if new.email_confirmed_at is not null then
    insert into public.miembros_despacho (despacho_id, usuario_id, rol, es_admin, permisos)
    select i.despacho_id, new.id, i.rol, false, i.permisos
    from public.invitaciones i
    where i.correo = new.email and i.aceptada_en is null and i.expira_en > now()
    on conflict (despacho_id, usuario_id) do nothing;

    update public.invitaciones
    set aceptada_en = now()
    where correo = new.email and aceptada_en is null and expira_en > now();
  end if;

  return new;
end;
$$;

revoke all on function public.aceptar_invitaciones_pendientes() from public, anon;
grant execute on function public.aceptar_invitaciones_pendientes() to authenticated;
revoke all on function public.crear_perfil_nuevo_usuario() from public, anon, authenticated;
