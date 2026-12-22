-- SFA assignment history and role-scoped reads for student records.

create table public.sfa_assignments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete restrict,
  sfa_profile_id uuid not null references public.profiles (id) on delete restrict,
  assigned_by_profile_id uuid not null default auth.uid()
    references public.profiles (id) on delete restrict,
  assigned_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  constraint sfa_assignments_dates_check check (ended_at is null or ended_at >= assigned_at)
);

-- A student has at most one current SFA. End the old row before inserting a
-- reassignment; old rows remain available as history.
create unique index sfa_assignments_one_active_per_student_uidx
  on public.sfa_assignments (student_id)
  where ended_at is null;
create index sfa_assignments_active_sfa_student_idx
  on public.sfa_assignments (sfa_profile_id, student_id)
  where ended_at is null;
create index sfa_assignments_student_history_idx
  on public.sfa_assignments (student_id, assigned_at desc);

-- A referenced profile must currently have the SFA role. Only administrators
-- can write assignments through RLS; this trigger validates the target role.
create function public.require_sfa_assignment_target()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = new.sfa_profile_id
      and p.role = 'sfa'::public.app_role
      and p.is_active
  ) then
    raise exception 'Assignment target must be an active SFA profile';
  end if;
  return new;
end;
$$;
create trigger sfa_assignments_require_sfa_target
  before insert or update of sfa_profile_id on public.sfa_assignments
  for each row execute function public.require_sfa_assignment_target();

create function public.is_active_sfa()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'sfa'::public.app_role
      and p.is_active
  );
$$;
revoke all on function public.is_active_sfa() from public;
grant execute on function public.is_active_sfa() to authenticated;

alter table public.sfa_assignments enable row level security;

create policy "SFAs read their assignments" on public.sfa_assignments
  for select to authenticated
  using (
    sfa_profile_id = (select auth.uid())
    and (select public.is_active_sfa())
  );
create policy "Administrators read all assignments" on public.sfa_assignments
  for select to authenticated
  using ((select public.is_administrator()));
create policy "Administrators create assignments" on public.sfa_assignments
  for insert to authenticated
  with check ((select public.is_administrator()));
create policy "Administrators update assignments" on public.sfa_assignments
  for update to authenticated
  using ((select public.is_administrator()))
  with check ((select public.is_administrator()));
-- No DELETE policy: assignment rows are ended, not removed, to retain history.
grant select, insert, update on public.sfa_assignments to authenticated;

-- Students keep their existing own-row policy. This additional permissive
-- SELECT policy exposes a record to an SFA only while the assignment is active.
create policy "SFAs read assigned student records" on public.students
  for select to authenticated
  using (
    exists (
      select 1 from public.sfa_assignments a
      where a.student_id = students.id
        and a.sfa_profile_id = (select auth.uid())
        and a.ended_at is null
        and (select public.is_active_sfa())
    )
  );

-- An SFA needs the student's profile details to review their record. The
-- assignment join is RLS-filtered to the caller's own assignments.
create policy "SFAs read assigned student profiles" on public.profiles
  for select to authenticated
  using (
    exists (
      select 1
      from public.students s
      join public.sfa_assignments a on a.student_id = s.id
      where s.profile_id = profiles.id
        and a.sfa_profile_id = (select auth.uid())
        and a.ended_at is null
        and (select public.is_active_sfa())
    )
  );

