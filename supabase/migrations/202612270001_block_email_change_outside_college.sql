-- ADR 0003: the before-user-created hook only checks new accounts. This trigger
-- applies the same domain rule when an existing account changes its email.

create table if not exists public.allowed_email_domains (
  domain text primary key check (domain = lower(trim(domain)) and domain <> '')
);
alter table public.allowed_email_domains enable row level security;
revoke all on public.allowed_email_domains from anon, authenticated;
insert into public.allowed_email_domains (domain) values ('gcek.ac.in')
  on conflict do nothing;

create or replace function public.enforce_college_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate text;
begin
  -- email_change holds a requested address that is still awaiting confirmation.
  foreach candidate in array array[
    case when new.email is distinct from old.email
      then coalesce(new.email, '') end,
    case when new.email_change is distinct from old.email_change
      then nullif(new.email_change, '') end
  ] loop
    if candidate is null then
      continue;
    end if;
    -- Exactly one @, a non-empty local part, and an exact domain match.
    if candidate !~ '^[^@[:space:]]+@[^@[:space:]]+$' or not exists (
      select 1 from public.allowed_email_domains d
      where d.domain = lower(split_part(candidate, '@', 2))
    ) then
      raise exception 'Email must be a college address';
    end if;
  end loop;
  return new;
end;
$$;
revoke all on function public.enforce_college_email_change() from public;

drop trigger if exists enforce_college_email_change on auth.users;
create trigger enforce_college_email_change
  before update of email, email_change on auth.users
  for each row execute function public.enforce_college_email_change();
