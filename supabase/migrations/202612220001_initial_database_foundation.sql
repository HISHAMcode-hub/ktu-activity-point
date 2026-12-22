-- Initial identity and student-record foundation.
-- First administrator setup is documented in supabase/README.md.

create type public.app_role as enum ('student', 'sfa', 'administrator');
create type public.student_category as enum ('regular', 'lateral', 'pwd');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'student',
  full_name text not null check (length(trim(full_name)) > 0),
  email text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index profiles_email_lower_uidx on public.profiles (lower(email));

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  code text not null check (length(trim(code)) > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index departments_name_lower_uidx on public.departments (lower(name));
create unique index departments_code_lower_uidx on public.departments (lower(code));

create table public.academic_batches (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments (id) on delete restrict,
  batch_year smallint not null check (batch_year between 1900 and 2200),
  start_year smallint not null check (start_year between 1900 and 2200),
  expected_graduation_year smallint check (expected_graduation_year between 1900 and 2300),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint academic_batches_year_order_check check (
    expected_graduation_year is null or expected_graduation_year >= start_year
  ),
  constraint academic_batches_department_batch_year_key unique (department_id, batch_year)
);
create index academic_batches_department_id_idx on public.academic_batches (department_id);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles (id) on delete restrict,
  academic_batch_id uuid not null references public.academic_batches (id) on delete restrict,
  student_identifier text not null check (length(trim(student_identifier)) > 0),
  category public.student_category not null,
  joining_date date,
  expected_graduation_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint students_date_order_check check (
    expected_graduation_date is null
    or joining_date is null
    or expected_graduation_date >= joining_date
  )
);
create unique index students_identifier_lower_uidx on public.students (lower(student_identifier));
create index students_academic_batch_id_idx on public.students (academic_batch_id);

-- New Auth users receive a least-privileged profile. See supabase/README.md
-- for the trusted SQL Editor step that promotes the first administrator.
create function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, role, full_name, email)
  values (
    new.id,
    'student',
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    new.email
  );
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Even an administrator cannot change their own role through an authenticated
-- client. A trusted database administrator can still perform bootstrap SQL.
create function public.prevent_self_role_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) = old.id and new.role is distinct from old.role then
    raise exception 'Users cannot change their own role';
  end if;
  return new;
end;
$$;
create trigger profiles_prevent_self_role_change
  before update of role on public.profiles
  for each row execute function public.prevent_self_role_change();

-- SECURITY DEFINER prevents recursive profile-policy evaluation. The fixed
-- empty search_path and qualified table/function names limit name shadowing.
create function public.is_administrator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'administrator'::public.app_role
      and p.is_active
  );
$$;
revoke all on function public.is_administrator() from public;
grant execute on function public.is_administrator() to authenticated;

alter table public.profiles enable row level security;
alter table public.departments enable row level security;
alter table public.academic_batches enable row level security;
alter table public.students enable row level security;

create policy "Users read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Administrators read profiles" on public.profiles
  for select to authenticated using ((select public.is_administrator()));
create policy "Administrators insert profiles" on public.profiles
  for insert to authenticated with check ((select public.is_administrator()));
create policy "Administrators update profiles" on public.profiles
  for update to authenticated using ((select public.is_administrator()))
  with check ((select public.is_administrator()));
create policy "Administrators delete profiles" on public.profiles
  for delete to authenticated using ((select public.is_administrator()));

create policy "Authenticated users read departments" on public.departments
  for select to authenticated using (true);
create policy "Administrators manage departments" on public.departments
  for all to authenticated using ((select public.is_administrator()))
  with check ((select public.is_administrator()));

create policy "Authenticated users read academic batches" on public.academic_batches
  for select to authenticated using (true);
create policy "Administrators manage academic batches" on public.academic_batches
  for all to authenticated using ((select public.is_administrator()))
  with check ((select public.is_administrator()));

create policy "Students read own student record" on public.students
  for select to authenticated using (profile_id = (select auth.uid()));
create policy "Administrators read student records" on public.students
  for select to authenticated using ((select public.is_administrator()));
create policy "Administrators insert student records" on public.students
  for insert to authenticated with check ((select public.is_administrator()));
create policy "Administrators update student records" on public.students
  for update to authenticated using ((select public.is_administrator()))
  with check ((select public.is_administrator()));
create policy "Administrators delete student records" on public.students
  for delete to authenticated using ((select public.is_administrator()));

grant select, insert, update, delete on
  public.profiles, public.departments, public.academic_batches, public.students
  to authenticated;
