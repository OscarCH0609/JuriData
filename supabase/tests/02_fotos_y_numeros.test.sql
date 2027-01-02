-- Permisos de las fotos de clientes y unicidad del número de expediente.
-- Se corren con: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000000a', 'ana@ejemplo.test', '{"full_name":"Ana Prueba"}'),
  ('00000000-0000-4000-8000-00000000000b', 'beto@ejemplo.test', '{"full_name":"Beto Prueba"}');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a"}';
select public.crear_despacho('Despacho A', 'es');
insert into public.personas (despacho_id, relacion, tipo, nombre)
  select id, 'cliente', 'fisica', 'Persona Inventada' from public.despachos;
insert into public.expedientes (despacho_id, numero, titulo, cliente_id)
  select despacho_id, 'LAB-1', 'Caso', id from public.personas;

-- La ruta válida queda en una variable: Beto no puede consultar la persona.
select set_config('prueba.ruta', despacho_id || '/' || id
  || '/frente-11111111-1111-4111-8111-111111111111.jpg', true) from public.personas;

select ok(public.acceso_foto_cliente(current_setting('prueba.ruta'), true),
  'Ana puede subir una foto de su cliente');
select ok(not public.acceso_foto_cliente(replace(current_setting('prueba.ruta'), 'frente', 'firma'), true),
  'solo se aceptan los tipos de foto conocidos');
select ok(not public.acceso_foto_cliente(
  regexp_replace(current_setting('prueba.ruta'), '/[^/]+/', '/22222222-2222-4222-8222-222222222222/'), true),
  'no se suben fotos de una persona que no existe');
select throws_ok(
  $$ insert into public.expedientes (despacho_id, numero, titulo, cliente_id)
     select despacho_id, ' lab - 1 ', 'Otro', id from public.personas $$,
  '23505', null, 'el número no se repite aunque cambien mayúsculas o espacios');
select throws_ok(
  $$ insert into public.personas (despacho_id, relacion, tipo, nombre, estado_civil)
     select id, 'cliente', 'juridica', 'Empresa', 'casado' from public.despachos $$,
  '23514', null, 'una persona jurídica no tiene estado civil');

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000b"}';
select ok(not public.acceso_foto_cliente(current_setting('prueba.ruta'), false),
  'Beto no ve las fotos de otro despacho');
select ok(not public.acceso_foto_cliente(current_setting('prueba.ruta'), true),
  'Beto no sube fotos a otro despacho');

select * from finish();
rollback;
