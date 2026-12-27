-- Minimal read-only RPC for the Supabase free-tier keep-alive workflow.
-- Runs a query inside PostgreSQL without exposing any table data or allowing writes.
begin;

create or replace function public.keep_alive()
returns boolean
language sql
stable
set search_path = ''
as $$
  select true;
$$;
revoke all on function public.keep_alive() from public;
grant execute on function public.keep_alive() to anon, authenticated;

commit;
notify pgrst, 'reload schema';
