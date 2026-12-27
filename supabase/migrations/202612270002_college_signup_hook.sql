-- ADR 0003: before-user-created hook. Run after 202612270001 (it creates
-- allowed_email_domains), then enable it under Authentication, Hooks.

create or replace function public.hook_allow_only_college_email(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate text := coalesce(event -> 'user' ->> 'email', '');
begin
  if candidate ~ '^[^@[:space:]]+@[^@[:space:]]+$' and exists (
    select 1 from public.allowed_email_domains d
    where d.domain = lower(split_part(candidate, '@', 2))
  ) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object(
    'http_code', 403, 'message', 'Use your college email account'));
end;
$$;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.hook_allow_only_college_email(jsonb) to supabase_auth_admin;
revoke execute on function public.hook_allow_only_college_email(jsonb)
  from authenticated, anon, public;
