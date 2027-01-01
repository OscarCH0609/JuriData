-- Fase 2 — Clientes, contrapartes, áreas de práctica y plantillas de proceso.

create extension if not exists unaccent with schema extensions;

-- ---------------------------------------------------------------------------
-- Normalización para búsquedas y control de conflictos
-- ---------------------------------------------------------------------------

-- Minúsculas, sin tildes y con espacios simples: "  José  PÉREZ" → "jose perez".
create or replace function public.normalizar_texto(p text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select regexp_replace(lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(p, ''))), '\s+', ' ', 'g');
$$;

-- Solo letras y dígitos: "1-1234-0567" → "112340567".
create or replace function public.normalizar_identificacion(p text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select upper(regexp_replace(coalesce(p, ''), '[^0-9A-Za-z]', '', 'g'));
$$;

-- ---------------------------------------------------------------------------
-- Áreas de práctica (configurables por despacho)
-- ---------------------------------------------------------------------------

create table public.areas_practica (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 100),
  orden integer not null default 0,
  activa boolean not null default true,
  creado_en timestamptz not null default now(),
  unique (despacho_id, nombre)
);

-- ---------------------------------------------------------------------------
-- Personas: clientes y contrapartes en una sola tabla, para detectar conflictos
-- ---------------------------------------------------------------------------

create type public.tipo_persona as enum ('fisica', 'juridica');
create type public.tipo_identificacion as enum (
  'cedula_fisica', 'cedula_juridica', 'dimex', 'nite', 'pasaporte', 'institucion'
);
create type public.relacion_persona as enum ('cliente', 'contraparte');

create table public.personas (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  relacion public.relacion_persona not null,
  tipo public.tipo_persona not null,
  tipo_identificacion public.tipo_identificacion,
  identificacion text check (char_length(identificacion) <= 30),
  nombre text not null check (char_length(nombre) between 1 and 300),
  telefono text check (char_length(telefono) <= 30),
  correo extensions.citext,
  provincia text check (char_length(provincia) <= 50),
  canton text check (char_length(canton) <= 80),
  distrito text check (char_length(distrito) <= 80),
  direccion text check (char_length(direccion) <= 500),
  ocupacion text check (char_length(ocupacion) <= 120),
  notas text check (char_length(notas) <= 5000),
  -- Columnas derivadas para búsqueda y conflictos (las llena un trigger).
  nombre_normalizado text not null default '',
  identificacion_normalizada text not null default '',
  creado_por uuid references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create index personas_despacho_idx on public.personas (despacho_id, relacion);
create index personas_nombre_idx on public.personas (despacho_id, nombre_normalizado);
create index personas_identificacion_idx on public.personas (despacho_id, identificacion_normalizada)
  where identificacion_normalizada <> '';

create or replace function public.normalizar_persona()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.nombre := trim(new.nombre);
  new.nombre_normalizado := public.normalizar_texto(new.nombre);
  new.identificacion_normalizada := public.normalizar_identificacion(new.identificacion);
  return new;
end;
$$;

create trigger personas_normalizar before insert or update on public.personas
  for each row execute function public.normalizar_persona();
create trigger personas_actualizado before update on public.personas
  for each row execute function public.tocar_actualizado_en();

-- Busca posibles conflictos: misma identificación o mismo nombre, sin importar
-- tildes ni mayúsculas. Respeta RLS porque es security invoker.
create or replace function public.buscar_conflictos(
  p_despacho_id uuid,
  p_nombre text,
  p_identificacion text,
  p_excluir uuid default null
)
returns setof public.personas
language sql
stable
security invoker
set search_path = ''
as $$
  select p.*
  from public.personas p
  where p.despacho_id = p_despacho_id
    and (p_excluir is null or p.id <> p_excluir)
    and (
      (public.normalizar_identificacion(p_identificacion) <> ''
        and p.identificacion_normalizada = public.normalizar_identificacion(p_identificacion))
      or (char_length(public.normalizar_texto(p_nombre)) >= 5
        and p.nombre_normalizado = public.normalizar_texto(p_nombre))
    )
  limit 10;
$$;

-- ---------------------------------------------------------------------------
-- Plantillas de proceso, versionadas
-- ---------------------------------------------------------------------------
-- Editar una plantilla crea una fila nueva (version + 1) de la misma familia y
-- marca la anterior como no vigente. Los expedientes guardan el id exacto de la
-- versión con que se crearon, así que nunca cambian a sus espaldas.
--
-- etapas: [{ "nombre", "descripcion", "plazo_dias", "dias_habiles", "tareas": [texto] }]
-- campos: [{ "clave", "etiqueta", "tipo": texto|numero|fecha|lista, "opciones": [texto], "requerido" }]

create table public.plantillas_proceso (
  id uuid primary key default gen_random_uuid(),
  despacho_id uuid not null references public.despachos (id) on delete cascade,
  familia_id uuid not null,
  version integer not null default 1 check (version >= 1),
  vigente boolean not null default true,
  area_id uuid references public.areas_practica (id) on delete set null,
  nombre text not null check (char_length(nombre) between 1 and 200),
  descripcion text check (char_length(descripcion) <= 2000),
  honorarios_sugeridos numeric(14, 2) check (honorarios_sugeridos >= 0),
  etapas jsonb not null default '[]' check (jsonb_typeof(etapas) = 'array'),
  campos jsonb not null default '[]' check (jsonb_typeof(campos) = 'array'),
  archivada boolean not null default false,
  creado_por uuid references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now(),
  unique (familia_id, version)
);

create unique index plantillas_una_vigente on public.plantillas_proceso (familia_id) where vigente;
create index plantillas_despacho_idx on public.plantillas_proceso (despacho_id) where vigente;

-- Publica una nueva versión de una plantilla existente (o la primera, si p_familia es null).
create or replace function public.guardar_plantilla(
  p_despacho_id uuid,
  p_familia_id uuid,
  p_area_id uuid,
  p_nombre text,
  p_descripcion text,
  p_honorarios numeric,
  p_etapas jsonb,
  p_campos jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_familia uuid := coalesce(p_familia_id, gen_random_uuid());
  v_version integer;
  v_id uuid;
begin
  if not public.tiene_permiso(p_despacho_id, 'procesos') then
    raise exception 'sin permiso' using errcode = '42501';
  end if;

  select coalesce(max(version), 0) + 1 into v_version
  from public.plantillas_proceso
  where familia_id = v_familia and despacho_id = p_despacho_id;

  update public.plantillas_proceso set vigente = false
  where familia_id = v_familia and despacho_id = p_despacho_id and vigente;

  insert into public.plantillas_proceso (
    despacho_id, familia_id, version, vigente, area_id, nombre, descripcion,
    honorarios_sugeridos, etapas, campos, creado_por
  ) values (
    p_despacho_id, v_familia, v_version, true, p_area_id, p_nombre, p_descripcion,
    p_honorarios, coalesce(p_etapas, '[]'), coalesce(p_campos, '[]'), (select auth.uid())
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Siembra de ejemplo al crear el despacho
-- ---------------------------------------------------------------------------

create or replace function public.sembrar_ejemplos(p_despacho_id uuid, p_idioma text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lab uuid; v_con uuid; v_cca uuid; v_not uuid;
  en boolean := p_idioma = 'en';
begin
  insert into public.areas_practica (despacho_id, nombre, orden) values
    (p_despacho_id, case when en then 'Labor law' else 'Derecho laboral' end, 1) returning id into v_lab;
  insert into public.areas_practica (despacho_id, nombre, orden) values
    (p_despacho_id, case when en then 'Constitutional law' else 'Derecho constitucional' end, 2) returning id into v_con;
  insert into public.areas_practica (despacho_id, nombre, orden) values
    (p_despacho_id, case when en then 'Administrative litigation' else 'Contencioso-administrativo' end, 3) returning id into v_cca;
  insert into public.areas_practica (despacho_id, nombre, orden) values
    (p_despacho_id, case when en then 'Notarial practice' else 'Notariado' end, 4) returning id into v_not;

  if en then
    insert into public.plantillas_proceso (despacho_id, familia_id, area_id, nombre, descripcion, honorarios_sugeridos, etapas) values
    (p_despacho_id, gen_random_uuid(), v_lab, 'MEP teacher labor claim',
     'Claim for salary differences, annual raises, professional career steps or other rights of Ministry of Public Education staff.', 450000,
     '[{"nombre":"Consultation and document review","plazo_dias":5,"dias_habiles":true,"tareas":["Request personnel actions","Review pay stubs for the last 12 months","Sign the professional services agreement"]},
       {"nombre":"Administrative claim before the MEP","plazo_dias":30,"dias_habiles":false,"descripcion":"If there is no answer within the deadline, the administrative route is exhausted.","tareas":["Draft the claim","File it with Human Resources","Keep the filing receipt"]},
       {"nombre":"Lawsuit before the Labor Court","plazo_dias":10,"dias_habiles":true,"tareas":["Draft the lawsuit","Attach documentary evidence","File through the online system"]},
       {"nombre":"Preliminary hearing","dias_habiles":true,"tareas":["Prepare the evidence offer","Coordinate the client''s attendance"]},
       {"nombre":"Trial hearing","dias_habiles":true,"tareas":["Prepare questioning","Prepare closing arguments"]},
       {"nombre":"Judgment","plazo_dias":10,"dias_habiles":true,"tareas":["Notify the client","Assess a cassation appeal"]},
       {"nombre":"Enforcement of judgment","dias_habiles":true,"tareas":["File the settlement","Follow up on payment"]}]'),
    (p_despacho_id, gen_random_uuid(), v_con, 'Amparo appeal',
     'Appeal before the Constitutional Chamber for violation of fundamental rights.', 250000,
     '[{"nombre":"Analysis of the violation and evidence","plazo_dias":3,"dias_habiles":true,"tareas":["Interview the client","Gather evidence","Identify the respondent authority"]},
       {"nombre":"Filing the appeal","plazo_dias":2,"dias_habiles":true,"tareas":["Draft the appeal","File it with the Constitutional Chamber"]},
       {"nombre":"Report from the respondent authority","plazo_dias":3,"dias_habiles":true,"tareas":["Review the report","Assess a reply"]},
       {"nombre":"Ruling on the merits","dias_habiles":true,"tareas":["Inform the client of the result"]},
       {"nombre":"Enforcement and damages","dias_habiles":true,"tareas":["Verify compliance","Assess damages claim in administrative court"]}]'),
    (p_despacho_id, gen_random_uuid(), v_cca, 'Administrative litigation (ordinary proceeding)',
     'Lawsuit against a public administration before the Administrative Litigation Court.', 900000,
     '[{"nombre":"Preliminary study","plazo_dias":10,"dias_habiles":true,"tareas":["Review the administrative file","Assess optional exhaustion of the administrative route"]},
       {"nombre":"Filing the lawsuit","plazo_dias":5,"dias_habiles":true,"tareas":["Draft the lawsuit","Quantify the claims","File it"]},
       {"nombre":"Answer from the administration","plazo_dias":30,"dias_habiles":true,"tareas":["Review the answer","Prepare a reply to defenses"]},
       {"nombre":"Preliminary hearing","dias_habiles":true,"tareas":["Remedy procedural defects","Admission of evidence"]},
       {"nombre":"Oral and public trial","dias_habiles":true,"tareas":["Prepare experts and witnesses","Closing arguments"]},
       {"nombre":"Judgment","plazo_dias":15,"dias_habiles":true,"tareas":["Analyze the ruling","Assess cassation"]},
       {"nombre":"Enforcement","dias_habiles":true,"tareas":["Request enforcement before the enforcement judge"]}]'),
    (p_despacho_id, gen_random_uuid(), v_not, 'Real estate purchase and sale',
     'Public deed transferring a property registered in the National Registry.', null,
     '[{"nombre":"Registry and cadastral study","plazo_dias":3,"dias_habiles":true,"tareas":["Literal certificate of the property","Review the cadastral map","Check liens and annotations"]},
       {"nombre":"Cost estimate","plazo_dias":2,"dias_habiles":true,"tareas":["Fees according to the tariff","Stamps and registry fees","Transfer tax"]},
       {"nombre":"Draft deed","plazo_dias":3,"dias_habiles":true,"tareas":["Draft the deed","Send it to the parties for review"]},
       {"nombre":"Execution and signing","dias_habiles":true,"tareas":["Verify the identity of the parties","Sign in the protocol"]},
       {"nombre":"Tax payment","plazo_dias":5,"dias_habiles":true,"tareas":["Pay the transfer tax","Pay stamps"]},
       {"nombre":"Filing with the National Registry","plazo_dias":5,"dias_habiles":true,"tareas":["File the certified copy","Record the filing number"]},
       {"nombre":"Registration and delivery","dias_habiles":true,"tareas":["Check the registration","Deliver the certified copy to the client"]}]'),
    (p_despacho_id, gen_random_uuid(), v_not, 'Special power of attorney',
     'Granting of a special power of attorney.', null,
     '[{"nombre":"Drafting","plazo_dias":2,"dias_habiles":true,"tareas":["Define the powers","Draft the power of attorney"]},
       {"nombre":"Execution","dias_habiles":true,"tareas":["Sign in the protocol","Issue the certified copy"]}]');
  else
    insert into public.plantillas_proceso (despacho_id, familia_id, area_id, nombre, descripcion, honorarios_sugeridos, etapas) values
    (p_despacho_id, gen_random_uuid(), v_lab, 'Reclamo laboral de docente MEP',
     'Reclamo de diferencias salariales, anualidades, carrera profesional u otros derechos de personal del Ministerio de Educación Pública.', 450000,
     '[{"nombre":"Consulta y revisión de documentos","plazo_dias":5,"dias_habiles":true,"tareas":["Solicitar acciones de personal","Revisar colillas de pago de los últimos 12 meses","Firmar contrato de servicios profesionales"]},
       {"nombre":"Reclamo administrativo ante el MEP","plazo_dias":30,"dias_habiles":false,"descripcion":"Si no hay respuesta en el plazo, se tiene por agotada la vía.","tareas":["Redactar reclamo","Presentar en Dirección de Recursos Humanos","Guardar constancia de recibido"]},
       {"nombre":"Demanda ante el Juzgado de Trabajo","plazo_dias":10,"dias_habiles":true,"tareas":["Redactar demanda","Adjuntar prueba documental","Presentar por el Sistema de Gestión en Línea"]},
       {"nombre":"Audiencia preliminar","dias_habiles":true,"tareas":["Preparar ofrecimiento de prueba","Coordinar asistencia del cliente"]},
       {"nombre":"Audiencia de juicio","dias_habiles":true,"tareas":["Preparar interrogatorio","Preparar conclusiones"]},
       {"nombre":"Sentencia","plazo_dias":10,"dias_habiles":true,"tareas":["Notificar al cliente","Valorar recurso de casación"]},
       {"nombre":"Ejecución de sentencia","dias_habiles":true,"tareas":["Presentar liquidación","Dar seguimiento al pago"]}]'),
    (p_despacho_id, gen_random_uuid(), v_con, 'Recurso de amparo',
     'Recurso ante la Sala Constitucional por lesión de derechos fundamentales.', 250000,
     '[{"nombre":"Análisis de la lesión y prueba","plazo_dias":3,"dias_habiles":true,"tareas":["Entrevista al cliente","Recopilar prueba","Identificar autoridad recurrida"]},
       {"nombre":"Presentación del recurso","plazo_dias":2,"dias_habiles":true,"tareas":["Redactar recurso","Presentar ante la Sala Constitucional"]},
       {"nombre":"Informe de la autoridad recurrida","plazo_dias":3,"dias_habiles":true,"tareas":["Revisar informe","Valorar escrito de réplica"]},
       {"nombre":"Resolución por el fondo","dias_habiles":true,"tareas":["Comunicar resultado al cliente"]},
       {"nombre":"Ejecución y liquidación de daños","dias_habiles":true,"tareas":["Verificar cumplimiento","Valorar liquidación en vía contencioso-administrativa"]}]'),
    (p_despacho_id, gen_random_uuid(), v_cca, 'Proceso de conocimiento contencioso-administrativo',
     'Demanda contra una Administración Pública ante el Tribunal Contencioso Administrativo.', 900000,
     '[{"nombre":"Estudio previo","plazo_dias":10,"dias_habiles":true,"tareas":["Revisar expediente administrativo","Valorar agotamiento facultativo de la vía"]},
       {"nombre":"Presentación de la demanda","plazo_dias":5,"dias_habiles":true,"tareas":["Redactar demanda","Cuantificar pretensiones","Presentar"]},
       {"nombre":"Contestación de la Administración","plazo_dias":30,"dias_habiles":true,"tareas":["Revisar contestación","Preparar réplica a excepciones"]},
       {"nombre":"Audiencia preliminar","dias_habiles":true,"tareas":["Saneamiento","Admisión de prueba"]},
       {"nombre":"Juicio oral y público","dias_habiles":true,"tareas":["Preparar peritos y testigos","Conclusiones"]},
       {"nombre":"Sentencia","plazo_dias":15,"dias_habiles":true,"tareas":["Analizar fallo","Valorar casación"]},
       {"nombre":"Ejecución","dias_habiles":true,"tareas":["Gestionar ejecución ante el juez ejecutor"]}]'),
    (p_despacho_id, gen_random_uuid(), v_not, 'Compraventa de inmueble',
     'Escritura de traspaso de una finca inscrita en el Registro Nacional.', null,
     '[{"nombre":"Estudio registral y catastral","plazo_dias":3,"dias_habiles":true,"tareas":["Certificación literal de la finca","Revisar plano catastrado","Verificar gravámenes y anotaciones"]},
       {"nombre":"Cálculo de costos","plazo_dias":2,"dias_habiles":true,"tareas":["Honorarios según arancel","Timbres y derechos de registro","Impuesto de traspaso"]},
       {"nombre":"Proyecto de escritura","plazo_dias":3,"dias_habiles":true,"tareas":["Redactar proyecto","Enviar a las partes para revisión"]},
       {"nombre":"Otorgamiento y firma","dias_habiles":true,"tareas":["Verificar identidad de comparecientes","Firmar en protocolo"]},
       {"nombre":"Pago de impuestos","plazo_dias":5,"dias_habiles":true,"tareas":["Pagar impuesto de traspaso","Pagar timbres"]},
       {"nombre":"Presentación al Registro Nacional","plazo_dias":5,"dias_habiles":true,"tareas":["Presentar testimonio","Anotar número de presentación"]},
       {"nombre":"Inscripción y entrega","dias_habiles":true,"tareas":["Revisar inscripción","Entregar testimonio al cliente"]}]'),
    (p_despacho_id, gen_random_uuid(), v_not, 'Poder especial',
     'Otorgamiento de poder especial o especialísimo.', null,
     '[{"nombre":"Redacción","plazo_dias":2,"dias_habiles":true,"tareas":["Definir facultades","Redactar poder"]},
       {"nombre":"Otorgamiento","dias_habiles":true,"tareas":["Firmar en protocolo","Emitir testimonio"]}]');
  end if;
end;
$$;

revoke all on function public.sembrar_ejemplos(uuid, text) from public, anon, authenticated;

-- crear_despacho ahora también siembra áreas y plantillas de ejemplo.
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

  perform public.sembrar_ejemplos(v_despacho, p_idioma);

  return v_despacho;
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.areas_practica enable row level security;
alter table public.personas enable row level security;
alter table public.plantillas_proceso enable row level security;

create policy areas_select on public.areas_practica for select to authenticated
  using (public.es_miembro(despacho_id));
create policy areas_escritura on public.areas_practica for all to authenticated
  using (public.es_admin(despacho_id))
  with check (public.es_admin(despacho_id));

-- Clientes y contrapartes: quien tenga el módulo de clientes. Los de expedientes
-- también leen, porque cada expediente muestra su cliente y contraparte.
create policy personas_select on public.personas for select to authenticated
  using (public.tiene_permiso(despacho_id, 'clientes') or public.tiene_permiso(despacho_id, 'expedientes'));
create policy personas_insert on public.personas for insert to authenticated
  with check (public.tiene_permiso(despacho_id, 'clientes') or public.tiene_permiso(despacho_id, 'expedientes'));
create policy personas_update on public.personas for update to authenticated
  using (public.tiene_permiso(despacho_id, 'clientes'))
  with check (public.tiene_permiso(despacho_id, 'clientes'));
create policy personas_delete on public.personas for delete to authenticated
  using (public.es_admin(despacho_id));

create policy plantillas_select on public.plantillas_proceso for select to authenticated
  using (public.tiene_permiso(despacho_id, 'procesos') or public.tiene_permiso(despacho_id, 'expedientes'));
create policy plantillas_insert on public.plantillas_proceso for insert to authenticated
  with check (public.tiene_permiso(despacho_id, 'procesos'));
create policy plantillas_update on public.plantillas_proceso for update to authenticated
  using (public.tiene_permiso(despacho_id, 'procesos'))
  with check (public.tiene_permiso(despacho_id, 'procesos'));

-- Las versiones son inmutables: solo se puede cambiar vigente y archivada.
revoke update on public.plantillas_proceso from authenticated;
grant update (vigente, archivada) on public.plantillas_proceso to authenticated;
