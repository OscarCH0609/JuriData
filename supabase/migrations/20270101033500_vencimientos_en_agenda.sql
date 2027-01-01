-- El vencimiento de cada etapa se guarda en la agenda con un upsert sobre
-- etapa_id. Postgres no acepta un índice único parcial en ON CONFLICT si no se
-- repite su condición, y la API no permite indicarla: el guardado fallaba con
-- 42P10 y el plazo nunca llegaba a la agenda. Una restricción única completa
-- equivale a lo anterior, porque los valores nulos no chocan entre sí.
drop index if exists public.eventos_por_etapa;
alter table public.eventos add constraint eventos_etapa_unica unique (etapa_id);

-- Agrega los vencimientos que no llegaron a la agenda por esa falla.
insert into public.eventos
  (despacho_id, expediente_id, etapa_id, tipo, titulo, inicio, fin, todo_el_dia, creado_por)
select x.despacho_id, x.id, e.id, 'vencimiento', left(x.numero || ' · ' || e.nombre, 200),
  (e.vencimiento::text || 'T06:00:00Z')::timestamptz,
  (e.vencimiento::text || 'T06:00:00Z')::timestamptz,
  true, x.creado_por
from public.etapas_expediente e
join public.expedientes x on x.id = e.expediente_id
where e.vencimiento is not null and e.completada is null
on conflict (etapa_id) do nothing;
