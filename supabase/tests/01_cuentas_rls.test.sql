-- Pruebas de RLS de la fase 1. Se corren con: npx supabase test db
-- Cada prueba simula un usuario autenticado fijando el claim "sub" del JWT.
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

-- Usuarios ficticios
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@ejemplo.test', '{"full_name":"Ana Prueba"}'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@ejemplo.test', '{"full_name":"Beto Prueba"}'),
  ('00000000-0000-0000-0000-00000000000c', 'carla@ejemplo.test', '{"full_name":"Carla Prueba"}');

select is((select count(*)::int from public.perfiles), 3, 'el trigger crea un perfil por usuario');

-- Ana crea el despacho A
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
select lives_ok($$ select public.crear_despacho('Despacho A', 'es') $$, 'Ana crea su despacho');
select is((select count(*)::int from public.despachos), 1, 'Ana ve su despacho');
select ok(public.es_admin((select id from public.despachos limit 1)), 'Ana es administradora');

-- Ana invita a Carla
insert into public.invitaciones (despacho_id, correo, invitado_por)
select id, 'carla@ejemplo.test', '00000000-0000-0000-0000-00000000000a' from public.despachos;
select is((select count(*)::int from public.invitaciones), 1, 'Ana ve su invitación');

-- Beto crea el despacho B
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b"}';
select lives_ok($$ select public.crear_despacho('Despacho B', 'en') $$, 'Beto crea su despacho');
select is((select count(*)::int from public.despachos), 1, 'Beto solo ve su propio despacho');
select is((select nombre from public.despachos), 'Despacho B', 'el despacho visible es el de Beto');
select is((select count(*)::int from public.invitaciones), 0, 'Beto no ve invitaciones de A');
select is(
  (select count(*)::int from public.perfiles),
  1,
  'Beto no ve perfiles de otros despachos'
);

-- Beto intenta editar el despacho A (no lo ve, así que no actualiza nada)
update public.despachos set nombre = 'Hackeado' where nombre = 'Despacho A';
reset role;
select is(
  (select count(*)::int from public.despachos where nombre = 'Hackeado'),
  0,
  'Beto no puede modificar el despacho A'
);

-- Una cuenta con contraseña y el correo invitado no basta: podría ser de otra
-- persona, porque el registro no confirma el correo.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
select is(public.aceptar_invitaciones_pendientes(), 0, 'sin identidad de Google no se acepta la invitación');

-- Carla ingresa con Google (Google verificó su correo) y acepta la invitación
reset role;
insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values ('carla-google', '00000000-0000-0000-0000-00000000000c',
  '{"sub":"carla-google","email":"carla@ejemplo.test","email_verified":true}', 'google', now(), now(), now());
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
select is(public.aceptar_invitaciones_pendientes(), 1, 'Carla acepta su invitación');
select is((select nombre from public.despachos), 'Despacho A', 'Carla ve el despacho A');
select ok(
  not public.es_admin((select id from public.despachos limit 1)),
  'Carla entra como asistente, no como administradora'
);

select * from finish();
rollback;
