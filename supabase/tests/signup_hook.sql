-- Run on a throwaway database only, after email_change.sql.
\set ON_ERROR_STOP on
create role supabase_auth_admin;
\i supabase/migrations/202612270002_college_signup_hook.sql
set role supabase_auth_admin;
do $$
declare bad text;
begin
  if public.hook_allow_only_college_email('{"user":{"email":"A@GCEK.ac.in"}}') <> '{}' then
    raise 'college address refused';
  end if;
  foreach bad in array array['x@gmail.com', 'x@evilgcek.ac.in', 'x@gcek.ac.in.evil.com',
    'x@sub.gcek.ac.in', 'a@gcek.ac.in@evil.com', 'a@evil.com@gcek.ac.in', '@gcek.ac.in', '', null] loop
    if not public.hook_allow_only_college_email(
      jsonb_build_object('user', jsonb_build_object('email', bad))) ? 'error' then
      raise 'ACCEPTED %', bad;
    end if;
  end loop;
  if not public.hook_allow_only_college_email('{}') ? 'error' then raise 'ACCEPTED {}'; end if;
end $$;
\echo HOOK PASSED
