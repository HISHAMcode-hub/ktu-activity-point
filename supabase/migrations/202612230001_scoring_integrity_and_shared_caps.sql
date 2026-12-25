-- Correct scoring defects found in migration 005 without guessing unresolved
-- category caps or the handbook's conflicting group placement.
begin;

-- The handbook confirms the category minimums, but decision 5 leaves the
-- lateral-entry/PwD caps unresolved. Preserve those rows and thresholds while
-- making the cap explicitly unknown until an administrator confirms it.
alter table public.group_point_limits
  alter column cap_points drop not null;
alter table public.group_point_limits
  drop constraint if exists group_point_limits_check;
alter table public.group_point_limits
  drop constraint if exists group_point_limits_cap_points_check;
alter table public.group_point_limits
  add constraint group_point_limits_cap_points_check
  check (cap_points is null or cap_points >= minimum_points);
update public.group_point_limits
set cap_points = null, updated_at = now()
where category in ('lateral'::public.student_category, 'pwd'::public.student_category);

-- Handbook Table 2 gives 5 points per basic-swimming certificate and a
-- maximum of 10 points per student.
update public.activity_heads
set max_points_per_student = 10, updated_at = now()
where code = '1.21';

-- The front summary and Table 2 disagree about these heads. Keep them
-- unavailable for new submissions and exclude them from score totals until
-- decision 4 is settled.
update public.activity_heads
set is_active = false,
    description = concat_ws(E'\n', nullif(description, ''),
      'Temporarily inactive: KTU handbook group placement is unresolved (decision 4).'),
    updated_at = now()
where code in ('2.12', '2.21');

create table public.activity_point_cap_buckets (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (length(trim(code)) > 0),
  name text not null check (length(trim(name)) > 0),
  activity_group_id uuid not null references public.activity_groups(id) on delete restrict,
  cap_points numeric(7,2) not null check (cap_points >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.activity_point_cap_bucket_heads (
  bucket_id uuid not null references public.activity_point_cap_buckets(id) on delete cascade,
  activity_head_id uuid not null references public.activity_heads(id) on delete restrict,
  primary key (bucket_id, activity_head_id),
  unique (activity_head_id)
);
create index activity_point_cap_buckets_group_idx
  on public.activity_point_cap_buckets(activity_group_id, is_active);

insert into public.activity_point_cap_buckets(code, name, activity_group_id, cap_points)
select v.code, v.name, g.id, v.cap
from (values
  ('g1_community', 'Community service heads 1.6 and 1.7', 'group_i', 10::numeric),
  ('g2_tech_society', 'Competition heads 2.1 to 2.4', 'group_ii', 40::numeric),
  ('g2_paper', 'Paper presentation heads 2.7 to 2.10', 'group_ii', 40::numeric),
  ('g2_magazine_club', 'Magazine and hobby club heads 2.20 and 2.21', 'group_ii', 10::numeric),
  ('g3_iv_project', 'Industrial visit and best project heads 3.1 and 3.2', 'group_iii', 20::numeric),
  ('g3_innovation', 'Innovation heads 3.9 to 3.14', 'group_iii', 40::numeric),
  ('g3_hackathon', 'Hackathon heads 3.15 and 3.16', 'group_iii', 40::numeric)
) as v(code, name, group_code, cap)
join public.activity_groups g on g.code = v.group_code
on conflict (code) do nothing;

insert into public.activity_point_cap_bucket_heads(bucket_id, activity_head_id)
select b.id, h.id
from (values
  ('g1_community', '1.6'), ('g1_community', '1.7'),
  ('g2_tech_society', '2.1'), ('g2_tech_society', '2.2'),
  ('g2_tech_society', '2.3'), ('g2_tech_society', '2.4'),
  ('g2_paper', '2.7'), ('g2_paper', '2.8'), ('g2_paper', '2.9'), ('g2_paper', '2.10'),
  ('g2_magazine_club', '2.20'), ('g2_magazine_club', '2.21'),
  ('g3_iv_project', '3.1'), ('g3_iv_project', '3.2'),
  ('g3_innovation', '3.9'), ('g3_innovation', '3.10'), ('g3_innovation', '3.11'),
  ('g3_innovation', '3.11A'), ('g3_innovation', '3.12'), ('g3_innovation', '3.13'), ('g3_innovation', '3.14'),
  ('g3_hackathon', '3.15'), ('g3_hackathon', '3.16')
) as v(bucket_code, head_code)
join public.activity_point_cap_buckets b on b.code = v.bucket_code
join public.activity_heads h on h.code = v.head_code
on conflict do nothing;

alter table public.activity_point_cap_buckets enable row level security;
alter table public.activity_point_cap_bucket_heads enable row level security;
create policy "Authenticated users read activity point cap buckets"
  on public.activity_point_cap_buckets for select to authenticated using (true);
create policy "Administrators manage activity point cap buckets"
  on public.activity_point_cap_buckets for all to authenticated
  using ((select public.is_administrator())) with check ((select public.is_administrator()));
create policy "Authenticated users read activity point cap bucket heads"
  on public.activity_point_cap_bucket_heads for select to authenticated using (true);
create policy "Administrators manage activity point cap bucket heads"
  on public.activity_point_cap_bucket_heads for all to authenticated
  using ((select public.is_administrator())) with check ((select public.is_administrator()));
grant select, insert, update, delete on
  public.activity_point_cap_buckets, public.activity_point_cap_bucket_heads to authenticated;

drop view public.student_group_points;
create view public.student_group_points with (security_invoker = true) as
with per_head as (
  select s.student_id, h.id as activity_head_id, h.activity_group_id,
    least(sum(s.awarded_points), h.max_points_per_student) as points
  from public.submissions s
  join public.activity_heads h on h.id = s.activity_head_id
  where s.status = 'approved' and h.is_active
  group by s.student_id, h.id
), bucket_points as (
  select p.student_id, b.activity_group_id,
    least(sum(p.points), b.cap_points) as points
  from per_head p
  join public.activity_point_cap_bucket_heads bh on bh.activity_head_id = p.activity_head_id
  join public.activity_point_cap_buckets b on b.id = bh.bucket_id and b.is_active
  group by p.student_id, b.id, b.activity_group_id, b.cap_points
), bucket_totals as (
  select student_id, activity_group_id, sum(points) as points
  from bucket_points group by student_id, activity_group_id
), unbucketed_totals as (
  select p.student_id, p.activity_group_id, sum(p.points) as points
  from per_head p
  where not exists (select 1 from public.activity_point_cap_bucket_heads bh
                    where bh.activity_head_id = p.activity_head_id)
  group by p.student_id, p.activity_group_id
), group_scores as (
  select st.id as student_id, lim.activity_group_id, lim.minimum_points, lim.cap_points,
    coalesce(bt.points, 0) + coalesce(ut.points, 0) as approved_points
  from public.students st
  join public.group_point_limits lim on lim.category = st.category
  left join bucket_totals bt on bt.student_id = st.id and bt.activity_group_id = lim.activity_group_id
  left join unbucketed_totals ut on ut.student_id = st.id and ut.activity_group_id = lim.activity_group_id
)
select student_id, activity_group_id, minimum_points, cap_points, approved_points,
  case when cap_points is null then null else least(approved_points, cap_points) end as counted_points
from group_scores;
grant select on public.student_group_points to authenticated;

commit;
notify pgrst, 'reload schema';
