-- Supabase can link a verified Google email to an existing Auth account.
-- Reject the creation of a new Google account, leaving password signup intact.
create or replace function public.wms_before_user_created(event jsonb)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select case
    when event #>> '{user,app_metadata,provider}' = 'google' then
      jsonb_build_object('error', jsonb_build_object(
        'http_code', 403,
        'message', 'Gunakan akun Google dengan email yang sudah terdaftar di WMS.'
      ))
    else '{}'::jsonb
  end;
$$;

revoke execute on function public.wms_before_user_created(jsonb)
  from public, anon, authenticated;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.wms_before_user_created(jsonb) to supabase_auth_admin;
