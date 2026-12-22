-- KTU 2024 activity catalog and configurable point-rule structures.
-- Detailed activity heads and rule values are not seeded because the
-- repository does not include a verified handbook activity table.

create type public.point_rule_kind as enum ('fixed', 'per_unit', 'level_based', 'tiered');

create table public.activity_groups (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null unique,
  display_order smallint not null unique check (display_order > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activity_groups_code_format_check check (code ~ '^group_[i]+$')
);

create table public.group_point_limits (
  id uuid primary key default gen_random_uuid(),
  activity_group_id uuid not null references public.activity_groups (id) on delete restrict,
  category public.student_category not null,
  minimum_points numeric(7,2) not null check (minimum_points >= 0),
  cap_points numeric(7,2) not null check (cap_points >= minimum_points),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint group_point_limits_group_category_key unique (activity_group_id, category)
);
create index group_point_limits_category_idx on public.group_point_limits (category);

create table public.activity_heads (
  id uuid primary key default gen_random_uuid(),
  activity_group_id uuid not null references public.activity_groups (id) on delete restrict,
  code text not null check (length(trim(code)) > 0),
  name text not null check (length(trim(name)) > 0),
  description text,
  max_points_per_student numeric(7,2) check (max_points_per_student >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activity_heads_group_code_key unique (activity_group_id, code),
  constraint activity_heads_group_name_key unique (activity_group_id, name)
);
create index activity_heads_group_active_idx
  on public.activity_heads (activity_group_id, is_active, name);

create table public.point_rules (
  id uuid primary key default gen_random_uuid(),
  activity_head_id uuid not null unique references public.activity_heads (id) on delete cascade,
  rule_kind public.point_rule_kind not null,
  fixed_points numeric(7,2),
  points_per_unit numeric(7,2),
  unit_name text,
  max_units_per_student numeric(7,2) check (max_units_per_student > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint point_rules_shape_check check (
    (rule_kind = 'fixed'
      and fixed_points is not null and fixed_points >= 0
      and points_per_unit is null and unit_name is null and max_units_per_student is null)
    or (rule_kind = 'per_unit'
      and fixed_points is null
      and points_per_unit is not null and points_per_unit >= 0
      and unit_name is not null and length(trim(unit_name)) > 0)
    or (rule_kind in ('level_based', 'tiered')
      and fixed_points is null and points_per_unit is null
      and unit_name is null and max_units_per_student is null)
  )
);

-- Options represent levels, score bands, or role-based tiers. Numeric bounds
-- are optional because the documented rule patterns also include named roles.
create table public.point_rule_options (
  id uuid primary key default gen_random_uuid(),
  point_rule_id uuid not null references public.point_rules (id) on delete cascade,
  option_code text not null check (length(trim(option_code)) > 0),
  option_label text not null check (length(trim(option_label)) > 0),
  points numeric(7,2) not null check (points >= 0),
  minimum_score numeric(10,2),
  maximum_score numeric(10,2),
  display_order smallint not null check (display_order > 0),
  created_at timestamptz not null default now(),
  constraint point_rule_options_code_key unique (point_rule_id, option_code),
  constraint point_rule_options_order_key unique (point_rule_id, display_order),
  constraint point_rule_options_score_range_check check (
    minimum_score is null or maximum_score is null or maximum_score >= minimum_score
  )
);
create index point_rule_options_rule_idx on public.point_rule_options (point_rule_id, display_order);

-- The documents confirm three groups and the regular category's 40-point
-- minimum/cap per group. Other category caps remain unseeded pending decision 5.
insert into public.activity_groups (code, name, display_order)
values
  ('group_i', 'Activity Group I', 1),
  ('group_ii', 'Activity Group II', 2),
  ('group_iii', 'Activity Group III', 3);

insert into public.group_point_limits (activity_group_id, category, minimum_points, cap_points)
select id, 'regular'::public.student_category, 40, 40
from public.activity_groups;

alter table public.activity_groups enable row level security;
alter table public.group_point_limits enable row level security;
alter table public.activity_heads enable row level security;
alter table public.point_rules enable row level security;
alter table public.point_rule_options enable row level security;

create policy "Authenticated users read activity groups" on public.activity_groups
  for select to authenticated using (true);
create policy "Administrators manage activity groups" on public.activity_groups
  for all to authenticated using ((select public.is_administrator()))
  with check ((select public.is_administrator()));

create policy "Authenticated users read group point limits" on public.group_point_limits
  for select to authenticated using (true);
create policy "Administrators manage group point limits" on public.group_point_limits
  for all to authenticated using ((select public.is_administrator()))
  with check ((select public.is_administrator()));

create policy "Authenticated users read activity heads" on public.activity_heads
  for select to authenticated using (true);
create policy "Administrators manage activity heads" on public.activity_heads
  for all to authenticated using ((select public.is_administrator()))
  with check ((select public.is_administrator()));

create policy "Authenticated users read point rules" on public.point_rules
  for select to authenticated using (true);
create policy "Administrators manage point rules" on public.point_rules
  for all to authenticated using ((select public.is_administrator()))
  with check ((select public.is_administrator()));

create policy "Authenticated users read point rule options" on public.point_rule_options
  for select to authenticated using (true);
create policy "Administrators manage point rule options" on public.point_rule_options
  for all to authenticated using ((select public.is_administrator()))
  with check ((select public.is_administrator()));

grant select, insert, update, delete on
  public.activity_groups,
  public.group_point_limits,
  public.activity_heads,
  public.point_rules,
  public.point_rule_options
  to authenticated;
