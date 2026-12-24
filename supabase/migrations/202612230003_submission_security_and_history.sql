-- Close direct-write gaps in submission transitions and make decision history
-- append-only while retaining its submission reference after permitted deletes.
begin;

create or replace function public.guard_submission_updates()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_is_student boolean;
  review_mode boolean := coalesce(current_setting('ktu.submission_review', true), '') = 'on';
begin
  new.updated_at := now();
  if review_mode then return new; end if;

  if new.awarded_points is distinct from old.awarded_points
    or new.status_reason is distinct from old.status_reason then
    raise exception 'Review fields can be changed only through the review action';
  end if;

  select s.profile_id = (select auth.uid()) into actor_is_student
  from public.students s where s.id = old.student_id;

  if coalesce(actor_is_student, false) then
    if old.status not in ('submitted'::public.submission_status, 'needs_fix'::public.submission_status) then
      raise exception 'Students can edit only submitted or needs-fix submissions';
    end if;
    if new.student_id is distinct from old.student_id then
      raise exception 'Students cannot change submission ownership';
    end if;
    if new.awarded_points is distinct from old.awarded_points then
      raise exception 'Students cannot change awarded points';
    end if;
    if old.status = 'needs_fix'::public.submission_status then
      new.status := 'submitted'::public.submission_status;
      new.status_reason := null;
    elsif new.status is distinct from old.status then
      raise exception 'Students cannot change submission status directly';
    end if;
  elsif new.status is distinct from old.status then
    raise exception 'Submission status must be changed through a review or withdrawal action';
  end if;

  return new;
end;
$$;

create function public.guard_submission_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status <> 'submitted'::public.submission_status
    or new.awarded_points is not null or new.status_reason is not null then
    raise exception 'New submissions must start in submitted status without awarded points';
  end if;
  return new;
end;
$$;
create trigger submissions_guard_insert
  before insert on public.submissions
  for each row execute function public.guard_submission_insert();

create or replace function public.withdraw_submission(p_submission_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  current_status public.submission_status;
  owns_submission boolean;
begin
  select sub.status, s.profile_id = actor_id and p.is_active
  into current_status, owns_submission
  from public.submissions sub
  join public.students s on s.id = sub.student_id
  join public.profiles p on p.id = s.profile_id
  where sub.id = p_submission_id
  for update of sub;

  if not found or not coalesce(owns_submission, false) then
    raise exception 'Submission not found or not owned by the current active student';
  end if;
  if current_status not in ('submitted', 'needs_fix') then
    raise exception 'Only submitted or needs-fix submissions can be withdrawn';
  end if;

  perform set_config('ktu.submission_review', 'on', true);
  update public.submissions
  set status = 'withdrawn', status_reason = null, updated_at = now()
  where id = p_submission_id;
  perform set_config('ktu.submission_review', 'off', true);
end;
$$;
revoke all on function public.withdraw_submission(uuid) from public;
grant execute on function public.withdraw_submission(uuid) to authenticated;

create or replace function public.validate_submission_rule()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  rule_id uuid;
  kind public.point_rule_kind;
  head_active boolean;
begin
  select h.is_active, r.id, r.rule_kind into head_active, rule_id, kind
  from public.activity_heads h
  left join public.point_rules r on r.activity_head_id = h.id
  where h.id = new.activity_head_id;

  if not coalesce(head_active, false) then
    raise exception 'This activity is inactive and cannot accept submissions';
  end if;
  if kind is null then raise exception 'No point rule is set up for this activity'; end if;

  if kind in ('level_based', 'tiered') then
    if not exists (
      select 1 from public.point_rule_options o
      where o.id = new.point_rule_option_id and o.point_rule_id = rule_id
    ) then
      raise exception 'Choose a level or category for this activity';
    end if;
  else
    new.point_rule_option_id := null;
  end if;
  if kind = 'per_unit' then
    if new.units is null then raise exception 'Enter the number of hours'; end if;
  else
    new.units := null;
  end if;
  return new;
end;
$$;

-- Inactive SFAs lose submission and history visibility immediately after the
-- profile is deactivated, even if an assignment row remains open.
drop policy if exists "Students read own student record" on public.students;
create policy "Active students read own student record" on public.students
  for select to authenticated
  using (
    profile_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = students.profile_id and p.is_active)
  );

drop policy if exists "Students read own submissions" on public.submissions;
create policy "Active students read own submissions" on public.submissions
  for select to authenticated
  using (exists (
    select 1 from public.students s join public.profiles p on p.id = s.profile_id
    where s.id = submissions.student_id and s.profile_id = (select auth.uid()) and p.is_active
  ));

drop policy if exists "Students create own submissions" on public.submissions;
create policy "Active students create own submissions" on public.submissions
  for insert to authenticated
  with check (status = 'submitted' and exists (
    select 1 from public.students s join public.profiles p on p.id = s.profile_id
    where s.id = submissions.student_id and s.profile_id = (select auth.uid()) and p.is_active
  ));

drop policy if exists "Students edit own pending submissions" on public.submissions;
create policy "Active students edit own pending submissions" on public.submissions
  for update to authenticated
  using (status in ('submitted', 'needs_fix') and exists (
    select 1 from public.students s join public.profiles p on p.id = s.profile_id
    where s.id = submissions.student_id and s.profile_id = (select auth.uid()) and p.is_active
  ))
  with check (exists (
    select 1 from public.students s join public.profiles p on p.id = s.profile_id
    where s.id = submissions.student_id and s.profile_id = (select auth.uid()) and p.is_active
  ));

drop policy if exists "Students read own submission history" on public.submission_decisions;
create policy "Active students read own submission history" on public.submission_decisions
  for select to authenticated
  using (exists (
    select 1 from public.submissions sub
    join public.students s on s.id = sub.student_id
    join public.profiles p on p.id = s.profile_id
    where sub.id = submission_decisions.submission_id
      and s.profile_id = (select auth.uid()) and p.is_active
  ));

drop policy if exists "SFAs read assigned submissions" on public.submissions;
create policy "SFAs read assigned submissions" on public.submissions
  for select to authenticated
  using (
    exists (
      select 1 from public.sfa_assignments a
      where a.student_id = submissions.student_id
        and a.sfa_profile_id = (select auth.uid()) and a.ended_at is null
    ) and (select public.is_active_sfa())
  );

drop policy if exists "SFAs read assigned submission history" on public.submission_decisions;
create policy "SFAs read assigned submission history" on public.submission_decisions
  for select to authenticated
  using (
    exists (
      select 1 from public.submissions sub
      join public.sfa_assignments a on a.student_id = sub.student_id
      where sub.id = submission_decisions.submission_id
        and a.sfa_profile_id = (select auth.uid()) and a.ended_at is null
    ) and (select public.is_active_sfa())
  );

revoke insert, update, delete, truncate, references, trigger
  on public.submission_decisions from public, anon, authenticated;
grant select on public.submission_decisions to authenticated;

create or replace function public.guard_submission_decision_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Submission decision history is append-only';
  end if;
  -- The FK may detach a deleted submission. Keep the immutable reference and
  -- every decision field intact while allowing only that FK-maintenance edit.
  if old.submission_id is not null
    and new.submission_id is null
    and new.id is not distinct from old.id
    and new.submission_ref is not distinct from old.submission_ref
    and new.actor_profile_id is not distinct from old.actor_profile_id
    and new.status_after is not distinct from old.status_after
    and new.reason is not distinct from old.reason
    and new.created_at is not distinct from old.created_at then
    return new;
  end if;
  raise exception 'Submission decision history is append-only';
end;
$$;
create trigger submission_decisions_append_only
  before update or delete on public.submission_decisions
  for each row execute function public.guard_submission_decision_history();

commit;
notify pgrst, 'reload schema';
