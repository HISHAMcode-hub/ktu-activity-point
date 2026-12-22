-- Adds everything the application code expects but migrations 0001-0004 lack,
-- and loads the activity list. Safe to run more than once.
begin;

alter table public.submissions
  add column if not exists point_rule_option_id uuid
    references public.point_rule_options (id) on delete restrict,
  add column if not exists units numeric(7,2) check (units > 0),
  add column if not exists awarded_points numeric(7,2) check (awarded_points >= 0);

grant insert (point_rule_option_id, units) on public.submissions to authenticated;
grant update (point_rule_option_id, units) on public.submissions to authenticated;

-- The level/category and hours must match the chosen activity.
create or replace function public.validate_submission_rule()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  rule_id uuid;
  kind public.point_rule_kind;
begin
  select r.id, r.rule_kind into rule_id, kind
  from public.point_rules r where r.activity_head_id = new.activity_head_id;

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
    if new.units is null then
      raise exception 'Enter the number of hours';
    end if;
  else
    new.units := null;
  end if;
  return new;
end;
$$;
drop trigger if exists submissions_validate_rule on public.submissions;
create trigger submissions_validate_rule
  before insert or update of activity_head_id, point_rule_option_id, units
  on public.submissions
  for each row execute function public.validate_submission_rule();

-- A withdrawn claim must not block submitting the same certificate again.
drop index if exists public.submissions_certificate_organiser_uidx;
create unique index submissions_certificate_organiser_uidx
  on public.submissions (
    lower(regexp_replace(trim(certificate_id), '\s+', ' ', 'g')),
    lower(regexp_replace(trim(organiser), '\s+', ' ', 'g'))
  )
  where certificate_id is not null and length(trim(certificate_id)) > 0
    and status <> 'withdrawn';

-- The app sends p_points; the old three-argument version cannot accept it.
drop function if exists public.review_submission(uuid, public.submission_status, text);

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
  head_max numeric;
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
    select least(
             coalesce(o.points, r.fixed_points, r.points_per_unit * sub.units),
             h.max_points_per_student
           ), h.max_points_per_student
    into rule_points, head_max
    from public.activity_heads h
    join public.point_rules r on r.activity_head_id = h.id
    left join public.point_rule_options o on o.id = sub.point_rule_option_id
    where h.id = sub.activity_head_id;

    if rule_points is null then
      raise exception 'No point rule is set up for this activity';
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

-- Thresholds for all three categories (Activity Points Handbook, 2024 Scheme).
insert into public.group_point_limits (activity_group_id, category, minimum_points, cap_points)
select g.id, c.category::public.student_category, c.points, c.points
from public.activity_groups g
cross join (values ('regular', 40), ('lateral', 30), ('pwd', 20)) as c(category, points)
on conflict (activity_group_id, category) do nothing;

-- Activity heads and rules, from Table 2 of the handbook.
create temporary table seed on commit drop as
select * from jsonb_to_recordset($json$
[
{"g":"group_i","code":"1.1","name":"Sports/Games/Arts - participation","max":null,"kind":"level_based","pts":null,"options":[{"l":"College (Level 1)","p":1},{"l":"Zonal (Level 2)","p":5},{"l":"State (Level 3)","p":10},{"l":"National (Level 4)","p":20},{"l":"International (Level 5)","p":40}]},
{"g":"group_i","code":"1.2","name":"Sports/Games/Arts - winner, single event","max":null,"kind":"level_based","pts":null,"options":[{"l":"College (Level 1)","p":5},{"l":"Zonal (Level 2)","p":10},{"l":"State (Level 3)","p":20},{"l":"National (Level 4)","p":40},{"l":"International (Level 5)","p":40}]},
{"g":"group_i","code":"1.3","name":"Sports/Games/Arts - winner, group event","max":null,"kind":"level_based","pts":null,"options":[{"l":"College (Level 1)","p":3},{"l":"Zonal (Level 2)","p":5},{"l":"State (Level 3)","p":15},{"l":"National (Level 4)","p":30},{"l":"International (Level 5)","p":40}]},
{"g":"group_i","code":"1.4","name":"Publication in college magazine","max":20,"kind":"fixed","pts":5,"options":[]},
{"g":"group_i","code":"1.5","name":"Four-wheeler driving licence","max":5,"kind":"fixed","pts":5,"options":[]},
{"g":"group_i","code":"1.6","name":"Community service (two days)","max":10,"kind":"fixed","pts":5,"options":[]},
{"g":"group_i","code":"1.7","name":"Community service (up to one week)","max":null,"kind":"fixed","pts":10,"options":[]},
{"g":"group_i","code":"1.8","name":"Blood donation","max":10,"kind":"fixed","pts":5,"options":[]},
{"g":"group_i","code":"1.9","name":"THRIVE project (per semester)","max":20,"kind":"fixed","pts":10,"options":[]},
{"g":"group_i","code":"1.10","name":"Tree planting","max":5,"kind":"fixed","pts":5,"options":[]},
{"g":"group_i","code":"1.11","name":"NSS volunteership (two years)","max":null,"kind":"fixed","pts":30,"options":[]},
{"g":"group_i","code":"1.12","name":"University level leadership camp","max":null,"kind":"fixed","pts":20,"options":[]},
{"g":"group_i","code":"1.13","name":"State level NSS festival or competition winner","max":null,"kind":"fixed","pts":15,"options":[]},
{"g":"group_i","code":"1.14","name":"Special service certificate (NSS/NCC)","max":null,"kind":"fixed","pts":15,"options":[]},
{"g":"group_i","code":"1.15","name":"State or national award","max":40,"kind":"tiered","pts":null,"options":[{"l":"State award","p":15},{"l":"National award","p":25}]},
{"g":"group_i","code":"1.16","name":"Approved national camp (NIC/NYF/Pre-RDC)","max":null,"kind":"fixed","pts":15,"options":[]},
{"g":"group_i","code":"1.17","name":"Volunteer service, 10 days / 50 hours","max":null,"kind":"fixed","pts":15,"options":[]},
{"g":"group_i","code":"1.18","name":"Republic/Independence Day camp or international event","max":null,"kind":"fixed","pts":25,"options":[]},
{"g":"group_i","code":"1.19","name":"NCC certificate","max":null,"kind":"tiered","pts":null,"options":[{"l":"NCC B certificate","p":20},{"l":"NCC C certificate","p":30},{"l":"One year NCC with minimum parade attendance","p":10}]},
{"g":"group_i","code":"1.20","name":"First aid, CPR or fire safety training","max":10,"kind":"fixed","pts":5,"options":[]},
{"g":"group_i","code":"1.21","name":"Basic swimming","max":5,"kind":"fixed","pts":5,"options":[]},
{"g":"group_ii","code":"2.1","name":"Tech fest - participation","max":40,"kind":"level_based","pts":null,"options":[{"l":"College (Level 1)","p":2},{"l":"Zonal (Level 2)","p":5},{"l":"State (Level 3)","p":10},{"l":"National (Level 4)","p":20},{"l":"International (Level 5)","p":30}]},
{"g":"group_ii","code":"2.2","name":"Tech fest - winner","max":40,"kind":"level_based","pts":null,"options":[{"l":"College (Level 1)","p":5},{"l":"Zonal (Level 2)","p":10},{"l":"State (Level 3)","p":20},{"l":"National (Level 4)","p":40},{"l":"International (Level 5)","p":40}]},
{"g":"group_ii","code":"2.3","name":"Professional society competition - participation","max":40,"kind":"level_based","pts":null,"options":[{"l":"College (Level 1)","p":2},{"l":"Zonal (Level 2)","p":5},{"l":"State (Level 3)","p":10},{"l":"National (Level 4)","p":15},{"l":"International (Level 5)","p":20}]},
{"g":"group_ii","code":"2.4","name":"Professional society competition - winner","max":40,"kind":"level_based","pts":null,"options":[{"l":"College (Level 1)","p":3},{"l":"Zonal (Level 2)","p":7},{"l":"State (Level 3)","p":15},{"l":"National (Level 4)","p":25},{"l":"International (Level 5)","p":35}]},
{"g":"group_ii","code":"2.5","name":"Conference or workshop at IIT/NIT/NIRF top 100","max":15,"kind":"fixed","pts":5,"options":[]},
{"g":"group_ii","code":"2.6","name":"Poster presentation - participation","max":null,"kind":"fixed","pts":5,"options":[]},
{"g":"group_ii","code":"2.7","name":"Paper presentation at IIT/NIT/KTU event - participation","max":40,"kind":"fixed","pts":10,"options":[]},
{"g":"group_ii","code":"2.8","name":"Paper presentation at IIT/NIT/KTU event - winner","max":40,"kind":"tiered","pts":null,"options":[{"l":"First prize","p":20},{"l":"Second prize","p":15},{"l":"Third prize","p":15}]},
{"g":"group_ii","code":"2.9","name":"Paper presentation at KTU affiliated college - participation","max":40,"kind":"fixed","pts":5,"options":[]},
{"g":"group_ii","code":"2.10","name":"Paper presentation at KTU affiliated college - winner","max":40,"kind":"tiered","pts":null,"options":[{"l":"First prize","p":10},{"l":"Second prize","p":7},{"l":"Third prize","p":7}]},
{"g":"group_ii","code":"2.11","name":"Student professional society membership (2 years)","max":15,"kind":"tiered","pts":null,"options":[{"l":"Member","p":5},{"l":"Executive committee member","p":10},{"l":"Secretary / chapter lead / chair","p":15},{"l":"Event coordinator","p":5}]},
{"g":"group_ii","code":"2.12","name":"College or University Union","max":30,"kind":"tiered","pts":null,"options":[{"l":"College office bearer","p":20},{"l":"College executive member","p":15},{"l":"University office bearer","p":30},{"l":"University union member","p":25}]},
{"g":"group_ii","code":"2.13","name":"Department student association","max":10,"kind":"tiered","pts":null,"options":[{"l":"Executive member / office bearer","p":5},{"l":"Event coordinator","p":5}]},
{"g":"group_ii","code":"2.14","name":"Class representative (per year)","max":10,"kind":"fixed","pts":5,"options":[]},
{"g":"group_ii","code":"2.15","name":"Industrial visit coordinator","max":5,"kind":"fixed","pts":5,"options":[]},
{"g":"group_ii","code":"2.16","name":"Placement cell","max":10,"kind":"tiered","pts":null,"options":[{"l":"Executive committee member","p":5},{"l":"Coordinator / convenor","p":10}]},
{"g":"group_ii","code":"2.17","name":"IEDC cell","max":10,"kind":"tiered","pts":null,"options":[{"l":"Executive member / office bearer","p":5},{"l":"Event coordinator","p":5}]},
{"g":"group_ii","code":"2.18","name":"YIP student coordinator","max":10,"kind":"fixed","pts":5,"options":[]},
{"g":"group_ii","code":"2.19","name":"STRIDE volunteering and membership","max":20,"kind":"tiered","pts":null,"options":[{"l":"Certified volunteer","p":5},{"l":"Member","p":5},{"l":"Leadership team","p":10},{"l":"Project lead L1","p":10},{"l":"Project lead L2","p":15},{"l":"Project lead L5","p":20}]},
{"g":"group_ii","code":"2.20","name":"College magazine editorial board","max":10,"kind":"fixed","pts":5,"options":[]},
{"g":"group_ii","code":"2.21","name":"Hobby club executive or convenor","max":null,"kind":"fixed","pts":5,"options":[]},
{"g":"group_ii","code":"2.22","name":"FOSS / ICFOSS activities","max":20,"kind":"tiered","pts":null,"options":[{"l":"Club member, 2+ activities","p":5},{"l":"Student lead / coordinator","p":10},{"l":"Workshop or bootcamp (2+ days)","p":5},{"l":"Hackathon / FOSS event","p":5},{"l":"Open-source contribution","p":10},{"l":"FOSS project or internship (15+ days)","p":10}]},
{"g":"group_ii","code":"2.23","name":"Short-term internship (2+ weeks)","max":10,"kind":"fixed","pts":10,"options":[]},
{"g":"group_ii","code":"2.24","name":"English proficiency test","max":30,"kind":"tiered","pts":null,"options":[{"l":"TOEFL 105+","p":30},{"l":"TOEFL 95-104","p":25},{"l":"TOEFL 80-94","p":20},{"l":"IELTS 7.5+","p":30},{"l":"IELTS 7.0","p":25},{"l":"IELTS 6.5","p":20},{"l":"PTE 76+","p":30},{"l":"PTE 65-75","p":25},{"l":"PTE 58-64","p":20},{"l":"BEC Higher","p":25},{"l":"BEC Vantage","p":20},{"l":"BEC Preliminary","p":15}]},
{"g":"group_ii","code":"2.25","name":"Aptitude test (GRE/GATE/CAT/GMAT)","max":30,"kind":"tiered","pts":null,"options":[{"l":"GRE 320+","p":30},{"l":"GRE 310-319","p":25},{"l":"GRE 300-309","p":20},{"l":"GATE rank within 5000","p":30},{"l":"GATE rank 5001-15000","p":25},{"l":"GATE qualified","p":20},{"l":"CAT 95+ percentile","p":30},{"l":"CAT 90-94 percentile","p":25},{"l":"CAT 85-89 percentile","p":20},{"l":"GMAT 700+","p":30},{"l":"GMAT 650-699","p":25},{"l":"GMAT 600-649","p":20}]},
{"g":"group_iii","code":"3.1","name":"Industrial visit report (S5 or S6)","max":20,"kind":"fixed","pts":5,"options":[]},
{"g":"group_iii","code":"3.2","name":"Best mini project / project / seminar","max":null,"kind":"fixed","pts":5,"options":[]},
{"g":"group_iii","code":"3.3","name":"Long-term internship (3.5+ months)","max":null,"kind":"fixed","pts":15,"options":[]},
{"g":"group_iii","code":"3.4","name":"LEAP - IIT Madras bootcamps and courses","max":30,"kind":"tiered","pts":null,"options":[{"l":"Bootcamps LPB01 and LPB02","p":10},{"l":"LEAP course","p":15},{"l":"LEAP project / prototype","p":20}]},
{"g":"group_iii","code":"3.5","name":"Young Innovators Programme (YIP)","max":35,"kind":"tiered","pts":null,"options":[{"l":"Idea accepted","p":5},{"l":"Shortlisted for district round","p":10},{"l":"District winner / finalist","p":20},{"l":"State winner","p":35}]},
{"g":"group_iii","code":"3.6","name":"STRIDE innovation challenge","max":35,"kind":"tiered","pts":null,"options":[{"l":"Phase 1 completed","p":5},{"l":"Top 100+ teams","p":10},{"l":"State finalist","p":20},{"l":"State winner","p":35}]},
{"g":"group_iii","code":"3.7","name":"GDC AI workforce internship","max":35,"kind":"tiered","pts":null,"options":[{"l":"Grading test completed","p":5},{"l":"Learning track completed","p":15},{"l":"Fellowship coursework completed","p":25},{"l":"6-month internship completed","p":35}]},
{"g":"group_iii","code":"3.8","name":"ICFOSS certified FOSS solution","max":25,"kind":"fixed","pts":25,"options":[]},
{"g":"group_iii","code":"3.9","name":"Registered start-up company","max":40,"kind":"fixed","pts":30,"options":[]},
{"g":"group_iii","code":"3.10","name":"Patent","max":40,"kind":"tiered","pts":null,"options":[{"l":"Filed","p":20},{"l":"Published","p":30},{"l":"Granted","p":40},{"l":"Licensed","p":40}]},
{"g":"group_iii","code":"3.11","name":"Prototype development and testing","max":40,"kind":"fixed","pts":40,"options":[]},
{"g":"group_iii","code":"3.11A","name":"Innovative technology adopted by industry","max":40,"kind":"fixed","pts":40,"options":[]},
{"g":"group_iii","code":"3.12","name":"Venture capital or angel funding","max":40,"kind":"fixed","pts":40,"options":[]},
{"g":"group_iii","code":"3.13","name":"Societal innovation","max":40,"kind":"fixed","pts":40,"options":[]},
{"g":"group_iii","code":"3.14","name":"Journal publication","max":40,"kind":"tiered","pts":null,"options":[{"l":"SCI/Scopus Q1-Q2","p":40},{"l":"SCI/Scopus Q3-Q4","p":25}]},
{"g":"group_iii","code":"3.15","name":"National hackathon","max":40,"kind":"tiered","pts":null,"options":[{"l":"First prize","p":40},{"l":"Second prize","p":35},{"l":"Third prize","p":30}]},
{"g":"group_iii","code":"3.16","name":"International hackathon","max":40,"kind":"tiered","pts":null,"options":[{"l":"First prize","p":40},{"l":"Second or third prize","p":35},{"l":"Participation","p":30}]},
{"g":"group_iii","code":"3.17","name":"University approved skilling course (1 point per hour)","max":40,"kind":"per_unit","pts":1,"options":[]}
]
$json$::jsonb) as x(g text, code text, name text, max numeric, kind text, pts numeric, options jsonb);

insert into public.activity_heads (activity_group_id, code, name, max_points_per_student)
select g.id, s.code, s.name, s.max
from seed s join public.activity_groups g on g.code = s.g
on conflict do nothing;

insert into public.point_rules (activity_head_id, rule_kind, fixed_points, points_per_unit, unit_name)
select h.id, s.kind::public.point_rule_kind,
  case when s.kind = 'fixed' then s.pts end,
  case when s.kind = 'per_unit' then s.pts end,
  case when s.kind = 'per_unit' then 'hour' end
from seed s
join public.activity_groups g on g.code = s.g
join public.activity_heads h on h.activity_group_id = g.id and h.code = s.code
on conflict (activity_head_id) do nothing;

insert into public.point_rule_options (point_rule_id, option_code, option_label, points, display_order)
select r.id, 'option_' || o.n, o.value ->> 'l', (o.value ->> 'p')::numeric, o.n
from seed s
join public.activity_groups g on g.code = s.g
join public.activity_heads h on h.activity_group_id = g.id and h.code = s.code
join public.point_rules r on r.activity_head_id = h.id
cross join lateral jsonb_array_elements(s.options) with ordinality as o(value, n)
on conflict do nothing;

-- Counted points per student and group: head maximum first, then group cap.
-- security_invoker keeps Row Level Security in force for whoever is reading.
drop view if exists public.student_group_points;
create view public.student_group_points
with (security_invoker = true) as
with per_head as (
  select s.student_id, h.activity_group_id,
    least(sum(s.awarded_points), h.max_points_per_student) as points
  from public.submissions s
  join public.activity_heads h on h.id = s.activity_head_id
  where s.status = 'approved'
  group by s.student_id, h.id
)
select st.id as student_id, l.activity_group_id, l.minimum_points, l.cap_points,
  coalesce(sum(p.points), 0) as approved_points,
  least(coalesce(sum(p.points), 0), l.cap_points) as counted_points
from public.students st
join public.group_point_limits l on l.category = st.category
left join per_head p
  on p.student_id = st.id and p.activity_group_id = l.activity_group_id
group by st.id, l.activity_group_id, l.minimum_points, l.cap_points;
grant select on public.student_group_points to authenticated;

commit;

-- Make the API see the new columns, view and function immediately.
notify pgrst, 'reload schema';
