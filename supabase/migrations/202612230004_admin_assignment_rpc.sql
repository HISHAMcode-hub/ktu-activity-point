-- Atomic administrative SFA reassignment contract for a future admin UI.
begin;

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

  -- Serialize assignment changes for this student before ending/inserting rows.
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
  where a.student_id = p_student_id and a.ended_at is null
    and a.sfa_profile_id = p_sfa_profile_id;
  if found then return assignment_id; end if;

  update public.sfa_assignments
  set ended_at = now()
  where student_id = p_student_id and ended_at is null;

  insert into public.sfa_assignments(student_id, sfa_profile_id, assigned_by_profile_id)
  values (p_student_id, p_sfa_profile_id, actor_id)
  returning id into assignment_id;
  return assignment_id;
end;
$$;
revoke all on function public.assign_student_sfa(uuid, uuid) from public;
grant execute on function public.assign_student_sfa(uuid, uuid) to authenticated;

commit;
notify pgrst, 'reload schema';
