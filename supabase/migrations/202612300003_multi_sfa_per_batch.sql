-- Allow multiple active faculty advisors (SFAs) per student / academic batch.
-- Each student can be linked to all active approved SFAs of their own batch
-- without duplicating the same (student_id, sfa_profile_id) pair.
-- All existing RLS policies and review_submission already check EXISTS over
-- active sfa_assignments rows, so every assigned SFA can review immediately.
begin;

drop index if exists public.sfa_assignments_one_active_per_student_uidx;
create unique index if not exists sfa_assignments_one_active_per_pair_uidx
  on public.sfa_assignments (student_id, sfa_profile_id)
  where ended_at is null;

-- Add an active SFA to a student without ending other active SFAs (idempotent).
create or replace function public.assign_student_sfa(
  p_student_id uuid,
  p_sfa_profile_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  assignment_id uuid;
begin
  if not coalesce((select public.is_administrator()), false) then
    raise exception 'Only an active administrator can assign an SFA';
  end if;

  perform 1 from public.students s where s.id = p_student_id for update;
  if not found then raise exception 'Student not found'; end if;

  if not exists (
    select 1 from public.profiles p
    where p.id = p_sfa_profile_id
      and p.role = 'sfa'::public.app_role and p.is_active
  ) then
    raise exception 'Assignment target must be an active SFA profile';
  end if;

  select a.id into assignment_id
  from public.sfa_assignments a
  where a.student_id = p_student_id
    and a.sfa_profile_id = p_sfa_profile_id
    and a.ended_at is null;
  if found then return assignment_id; end if;

  insert into public.sfa_assignments (student_id, sfa_profile_id, assigned_by_profile_id)
  values (p_student_id, p_sfa_profile_id, actor_id)
  returning id into assignment_id;
  return assignment_id;
end;
$$;
revoke all on function public.assign_student_sfa(uuid, uuid) from public;
grant execute on function public.assign_student_sfa(uuid, uuid) to authenticated;

-- End one specific active (student, SFA) assignment while preserving history.
create or replace function public.remove_student_sfa(
  p_student_id uuid,
  p_sfa_profile_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not coalesce((select public.is_administrator()), false) then
    raise exception 'Only an active administrator can remove an SFA assignment';
  end if;

  update public.sfa_assignments
  set ended_at = now()
  where student_id = p_student_id
    and sfa_profile_id = p_sfa_profile_id
    and ended_at is null;
end;
$$;
revoke all on function public.remove_student_sfa(uuid, uuid) from public;
grant execute on function public.remove_student_sfa(uuid, uuid) to authenticated;

-- Allow multiple approved faculty advisors for the same batch and assign the
-- newly approved advisor to every student already in that batch.
create or replace function public.decide_faculty_request(p_profile_id uuid, p_approve boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  batch uuid;
begin
  if not coalesce(public.is_administrator(), false) then
    raise exception 'Only an active administrator can decide';
  end if;

  update public.faculty_requests
  set status = case when p_approve then 'approved' else 'rejected' end,
      decided_by = auth.uid()
  where profile_id = p_profile_id and status = 'pending'
  returning academic_batch_id into batch;

  if batch is null then raise exception 'No pending request'; end if;
  if not p_approve then return; end if;

  update public.profiles set role = 'sfa' where id = p_profile_id;

  insert into public.sfa_assignments (student_id, sfa_profile_id, assigned_by_profile_id)
  select s.id, p_profile_id, auth.uid()
  from public.students s
  where s.academic_batch_id = batch
    and not exists (
      select 1 from public.sfa_assignments a
      where a.student_id = s.id
        and a.sfa_profile_id = p_profile_id
        and a.ended_at is null
    );
end;
$$;
revoke all on function public.decide_faculty_request(uuid, boolean) from public, anon, authenticated;
grant execute on function public.decide_faculty_request(uuid, boolean) to authenticated;

-- Auto-assign newly registered students to ALL approved active advisors of their batch.
create or replace function public.assign_batch_advisor()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.sfa_assignments (student_id, sfa_profile_id, assigned_by_profile_id)
  select new.id, r.profile_id, coalesce(r.decided_by, r.profile_id)
  from public.faculty_requests r
  join public.profiles p on p.id = r.profile_id
  where r.academic_batch_id = new.academic_batch_id
    and r.status = 'approved'
    and p.role = 'sfa'::public.app_role
    and p.is_active
  on conflict (student_id, sfa_profile_id) where ended_at is null do nothing;
  return new;
end;
$$;

-- Backfill: assign every existing student to all currently approved active SFAs
-- of their own academic batch.
insert into public.sfa_assignments (student_id, sfa_profile_id, assigned_by_profile_id)
select s.id, r.profile_id, coalesce(r.decided_by, r.profile_id)
from public.students s
join public.faculty_requests r on r.academic_batch_id = s.academic_batch_id
join public.profiles p on p.id = r.profile_id
where r.status = 'approved'
  and p.role = 'sfa'::public.app_role
  and p.is_active
  and not exists (
    select 1 from public.sfa_assignments a
    where a.student_id = s.id
      and a.sfa_profile_id = r.profile_id
      and a.ended_at is null
  );

commit;
notify pgrst, 'reload schema';
