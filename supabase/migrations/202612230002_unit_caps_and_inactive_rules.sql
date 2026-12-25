-- Enforce configured per-unit limits at the authoritative approval boundary.
-- Also reject new scoring against inactive heads (including unresolved 2.12/2.21).
begin;

create or replace function public.review_submission(
  p_submission_id uuid,
  p_status public.submission_status,
  p_reason text default null,
  p_points numeric default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  actor_role public.app_role;
  actor_active boolean;
  sub public.submissions%rowtype;
  rule_points numeric;
  approved_units numeric;
  approved_head_points numeric;
  scoring_rule_kind public.point_rule_kind;
begin
  select p.role, p.is_active into actor_role, actor_active
  from public.profiles p where p.id = actor_id;
  if actor_id is null or not coalesce(actor_active, false)
    or actor_role not in ('sfa'::public.app_role, 'administrator'::public.app_role) then
    raise exception 'Only an active SFA or administrator can review submissions';
  end if;

  select * into sub from public.submissions s where s.id = p_submission_id for update;
  if not found then raise exception 'Submission not found'; end if;

  if actor_role = 'sfa'::public.app_role and not exists (
    select 1 from public.sfa_assignments a
    where a.student_id = sub.student_id
      and a.sfa_profile_id = actor_id and a.ended_at is null
  ) then
    raise exception 'SFA is not assigned to this student';
  end if;

  if not coalesce(
    (sub.status = 'submitted' and p_status in ('approved', 'rejected', 'needs_fix'))
    or (sub.status = 'approved' and p_status = 'revoked'), false
  ) then
    raise exception 'Invalid submission status transition';
  end if;
  if p_status in ('needs_fix', 'rejected', 'revoked')
    and nullif(trim(p_reason), '') is null then
    raise exception 'A reason is required for this review action';
  end if;

  if p_status = 'approved' then
    select r.rule_kind into scoring_rule_kind
    from public.point_rules r
    join public.activity_heads h on h.id = r.activity_head_id and h.is_active
    where h.id = sub.activity_head_id;
    if not found then
      raise exception 'No active point rule is set up for this activity';
    end if;

    if scoring_rule_kind in ('level_based', 'tiered') then
      if sub.point_rule_option_id is null or not exists (
        select 1 from public.point_rule_options o
        join public.point_rules r on r.id = o.point_rule_id
        where o.id = sub.point_rule_option_id
          and r.activity_head_id = sub.activity_head_id
      ) then
        raise exception 'Selected point option does not belong to this activity';
      end if;
    elsif sub.point_rule_option_id is not null then
      raise exception 'This activity does not accept a point option';
    end if;

    -- Serialize score-limit consumption for this student so concurrent reviews
    -- of different submissions cannot both spend the same remaining capacity.
    perform 1 from public.students s where s.id = sub.student_id for update;

    select coalesce(sum(s.units), 0), coalesce(sum(s.awarded_points), 0)
    into approved_units, approved_head_points
    from public.submissions s
    where s.student_id = sub.student_id
      and s.activity_head_id = sub.activity_head_id
      and s.status = 'approved';

    select case when h.max_points_per_student is null then
             coalesce(o.points, r.fixed_points,
               r.points_per_unit * least(
                 sub.units,
                 case when r.max_units_per_student is null then sub.units
                      else greatest(r.max_units_per_student - approved_units, 0) end
               ))
           else least(
             coalesce(o.points, r.fixed_points,
               r.points_per_unit * least(
                 sub.units,
                 case when r.max_units_per_student is null then sub.units
                      else greatest(r.max_units_per_student - approved_units, 0) end
               )),
             greatest(h.max_points_per_student - approved_head_points, 0)
           ) end
    into rule_points
    from public.activity_heads h
    join public.point_rules r on r.activity_head_id = h.id
    left join public.point_rule_options o
      on o.id = sub.point_rule_option_id and o.point_rule_id = r.id
    where h.id = sub.activity_head_id and h.is_active;

    if rule_points is null then
      raise exception 'No active point rule is set up for this activity';
    end if;
    if p_points is null or p_points < 0 or p_points > rule_points then
      raise exception 'Points must be between 0 and %', rule_points;
    end if;
    if p_points <> rule_points and nullif(trim(p_reason), '') is null then
      raise exception 'Add a reason when awarding fewer points than the rule';
    end if;
  end if;

  perform set_config('ktu.submission_review', 'on', true);
  update public.submissions
  set status = p_status,
      status_reason = nullif(trim(p_reason), ''),
      awarded_points = case when p_status = 'approved' then p_points end,
      updated_at = now()
  where id = p_submission_id;
  perform set_config('ktu.submission_review', 'off', true);
end;
$$;
revoke all on function public.review_submission(uuid, public.submission_status, text, numeric) from public;
grant execute on function public.review_submission(uuid, public.submission_status, text, numeric) to authenticated;

commit;
notify pgrst, 'reload schema';
