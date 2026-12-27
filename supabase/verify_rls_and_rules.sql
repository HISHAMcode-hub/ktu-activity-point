-- Read-only verification script for Supabase PostgreSQL (migrations 001-012).
-- Safe to run in the Supabase SQL Editor or against a disposable Postgres DB.
-- Returns one row per check with status 'PASS' or 'FAIL'.

with checks as (
  -- 1. RLS enabled on all core public tables
  select
    'RLS enabled on all core tables' as check_name,
    not exists (
      select 1
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public'
        and c.relkind = 'r'
        and c.relname in (
          'profiles', 'departments', 'academic_batches', 'students',
          'sfa_assignments', 'activity_groups', 'group_point_limits',
          'activity_heads', 'point_rules', 'point_rule_options',
          'activity_point_cap_buckets', 'activity_point_cap_bucket_heads',
          'submissions', 'submission_decisions'
        )
        and not c.relrowsecurity
    ) as passed

  union all
  -- 2. Expected security-definer helper and RPC functions exist
  select
    'Required RPCs and SECURITY DEFINER helpers exist',
    (
      select count(distinct p.proname)
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.proname in (
          'is_administrator', 'is_active_sfa', 'is_active_profile',
          'assign_student_sfa', 'review_submission', 'withdraw_submission',
          'keep_alive'
        )
    ) = 7

  union all
  -- 3. Security helpers are SECURITY DEFINER
  select
    'Role/activity helper functions are SECURITY DEFINER',
    (
      select bool_and(p.prosecdef)
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.proname in ('is_administrator', 'is_active_sfa', 'is_active_profile')
    ) is true

  union all
  -- 4. Migration 008 guards and append-only trigger are present and enabled
  select
    'Submission insert guard and append-only decision trigger enabled',
    (
      select count(distinct t.tgname)
      from pg_trigger t
      where not t.tgisinternal
        and t.tgenabled = 'O'
        and t.tgname in ('submissions_guard_insert', 'submission_decisions_append_only')
    ) = 2

  union all
  -- 5. Unresolved heads 2.12 and 2.21 stay inactive (decision #4)
  select
    'Heads 2.12 and 2.21 remain inactive pending decision 4',
    not exists (
      select 1 from public.activity_heads
      where code in ('2.12', '2.21') and is_active
    )

  union all
  -- 6. Lateral and PwD caps remain NULL (decision #5)
  select
    'Lateral and PwD group caps remain NULL pending decision 5',
    not exists (
      select 1 from public.group_point_limits
      where category in ('lateral', 'pwd') and cap_points is not null
    )

  union all
  -- 7. All 10 Table 2 shared cap buckets exist (migrations 006 + 011)
  select
    'All 10 Table 2 shared cap buckets exist',
    (
      select count(*)
      from public.activity_point_cap_buckets
      where code in (
        'g1_community', 'g1_nss_ncc', 'g1_health_safety',
        'g2_tech_society', 'g2_paper', 'g2_workshop_poster', 'g2_magazine_club',
        'g3_iv_project', 'g3_innovation', 'g3_hackathon'
      )
    ) = 10

  union all
  -- 8. At most one active SFA assignment per student
  select
    'No student has multiple active SFA assignments',
    not exists (
      select 1
      from public.sfa_assignments
      where ended_at is null
      group by student_id
      having count(*) > 1
    )

  union all
  -- 9. anon has no table privileges on sensitive tables
  select
    'anon has no privileges on profiles/students/assignments/submissions',
    not (
      has_table_privilege('anon', 'public.profiles', 'SELECT,INSERT,UPDATE,DELETE')
      or has_table_privilege('anon', 'public.students', 'SELECT,INSERT,UPDATE,DELETE')
      or has_table_privilege('anon', 'public.sfa_assignments', 'SELECT,INSERT,UPDATE,DELETE')
      or has_table_privilege('anon', 'public.submissions', 'SELECT,INSERT,UPDATE,DELETE')
      or has_table_privilege('anon', 'public.submission_decisions', 'SELECT,INSERT,UPDATE,DELETE')
    )

  union all
  -- 10. anon can execute keep_alive() and keep_alive() returns true
  select
    'keep_alive() callable by anon and returns true',
    has_function_privilege('anon', 'public.keep_alive()', 'EXECUTE')
    and (select public.keep_alive()) is true
)
select
  check_name,
  case when passed then 'PASS' else 'FAIL' end as result
from checks
order by check_name;
