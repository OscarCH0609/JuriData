-- Endurecimiento sugerido por el asesor de seguridad de Supabase.
--
-- Postgres concede EXECUTE a PUBLIC por defecto en cada función nueva. Ninguna de
-- estas es explotable (las de trigger fallan si se llaman por RPC y los helpers
-- devuelven false sin sesión), pero no tienen por qué estar expuestas.

-- Funciones de trigger: nadie las llama por la API.
revoke execute on function public.validar_cobro() from public, anon, authenticated;
revoke execute on function public.validar_escritura() from public, anon, authenticated;
revoke execute on function public.validar_expediente() from public, anon, authenticated;
revoke execute on function public.validar_hijo_expediente() from public, anon, authenticated;
revoke execute on function public.validar_notario() from public, anon, authenticated;

-- Helpers de autorización: solo los usan las políticas, que corren como authenticated.
revoke execute on function public.es_miembro(uuid) from public, anon;
revoke execute on function public.es_admin(uuid) from public, anon;
revoke execute on function public.tiene_permiso(uuid, text) from public, anon;
grant execute on function public.es_miembro(uuid) to authenticated;
grant execute on function public.es_admin(uuid) to authenticated;
grant execute on function public.tiene_permiso(uuid, text) to authenticated;
