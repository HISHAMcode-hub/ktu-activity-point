-- Break RLS recursion introduced by migration 008:
--   profiles ("SFAs read assigned student profiles") -> students
--   -> students ("Active students read own student record") -> profiles.
-- Use a SECURITY DEFINER helper matching is_administrator() and is_active_sfa().
begin;

create or replace function public.is_active_profile()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.is_active
  );
$$;
revoke all on function public.is_active_profile() from public;
grant execute on function public.is_active_profile() to authenticated;

drop policy if exists "Active students read own student record" on public.students;
create policy "Active students read own student record" on public.students
  for select to authenticated
  using (
    profile_id = (select auth.uid())
    and (select public.is_active_profile())
  );

drop policy if exists "Active students read own submissions" on public.submissions;
create policy "Active students read own submissions" on public.submissions
  for select to authenticated
  using (
    (select public.is_active_profile())
    and exists (
      select 1 from public.students s
      where s.id = submissions.student_id and s.profile_id = (select auth.uid())
    )
  );

drop policy if exists "Active students create own submissions" on public.submissions;
create policy "Active students create own submissions" on public.submissions
  for insert to authenticated
  with check (
    status = 'submitted'
    and (select public.is_active_profile())
    and exists (
      select 1 from public.students s
      where s.id = submissions.student_id and s.profile_id = (select auth.uid())
    )
  );

drop policy if exists "Active students edit own pending submissions" on public.submissions;
create policy "Active students edit own pending submissions" on public.submissions
  for update to authenticated
  using (
    status in ('submitted', 'needs_fix')
    and (select public.is_active_profile())
    and exists (
      select 1 from public.students s
      where s.id = submissions.student_id and s.profile_id = (select auth.uid())
    )
  )
  with check (
    (select public.is_active_profile())
    and exists (
      select 1 from public.students s
      where s.id = submissions.student_id and s.profile_id = (select auth.uid())
    )
  );

drop policy if exists "Active students read own submission history" on public.submission_decisions;
create policy "Active students read own submission history" on public.submission_decisions
  for select to authenticated
  using (
    (select public.is_active_profile())
    and exists (
      select 1 from public.submissions sub
      join public.students s on s.id = sub.student_id
      where sub.id = submission_decisions.submission_id
        and s.profile_id = (select auth.uid())
    )
  );

commit;
notify pgrst, 'reload schema';
