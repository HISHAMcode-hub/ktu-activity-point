# Supabase database setup

## Apply migrations

Apply migrations in `migrations/` to the intended Supabase project, in filename
order. For the initial setup, open that project's Supabase SQL Editor and run
`migrations/202612220001_initial_database_foundation.sql` once. This creates
tables, a profile trigger, and RLS policies; it does not seed college records.

## Create the first administrator

1. Create the intended administrator's Auth user in Supabase Authentication.
   The migration trigger creates a profile with the least-privileged `student`
   role. Keep public sign-up disabled in the application.
2. Copy that Auth user's UUID from the Authentication user list.
3. In the same project's SQL Editor, replace the example UUID and run:

   ```sql
   update public.profiles
   set role = 'administrator', updated_at = now()
   where id = '00000000-0000-0000-0000-000000000000'::uuid;
   ```

4. Confirm exactly one row was updated. The promoted user can then sign in.

Run this bootstrap only as the project owner/database administrator in the
Supabase SQL Editor. Authenticated users cannot change their own role; profile
updates require an already active administrator. Never put a database password
or Supabase service-role key in frontend code, a `NEXT_PUBLIC_` variable, or
this repository.

This initial migration does not define SFA assignments, point rules,
submissions, or evidence storage.

## Apply migrations 0005–0018 (required)

Run `migrations/202612220005_scoring_and_activity_catalog.sql` after 0004, then
apply migrations `202612230001_scoring_integrity_and_shared_caps.sql` and
`202612230002_unit_caps_and_inactive_rules.sql` in filename order, followed by
`202612230003_submission_security_and_history.sql` and
`202612230004_admin_assignment_rpc.sql`, and
`202612240001_fix_profiles_rls_recursion.sql` (010),
`202612250001_handbook_shared_cap_buckets.sql` (011), and
`202612250002_keep_alive_rpc.sql` (012). Migration 006 drops the
Postgres-generated `group_point_limits_check` constraint safely before
recreating `group_point_limits_cap_points_check`, leaves lateral-entry
and PwD counted scores unknown until their caps are confirmed, and disables
heads with unresolved group placement. Migration 007 applies configured
per-unit limits at approval time, subtracting already approved units and points
for the same student and head. Shared and group caps remain aggregate score
calculations; the handbook's exact allocation of those caps to individual
submissions is still pending decision 16. Migration 008 tightens direct-write
guards, rejects new claims against inactive heads, and protects append-only
decision history. Migration 009 provides atomic SFA reassignment for the admin dashboard
action. Migration 010 fixes the `42P17` infinite RLS recursion introduced by
008 by routing active-student profile checks through the `SECURITY DEFINER`
helper `public.is_active_profile()`. Migration 011 adds three confirmed Table 2
merged-cap buckets (`g1_nss_ncc` 40, `g1_health_safety` 10, `g2_workshop_poster`
15) from the official KTU 2024 Scheme handbook while leaving `2.12`/`2.21`
inactive and lateral/PwD `cap_points` null pending SFA confirmation. Migration
012 adds the read-only `public.keep_alive()` RPC for the 3-day GitHub Actions
keep-alive workflow without exposing any table data to `anon`. Migrations
006–010 have been applied and smoke-tested on a development Supabase project
(admin SFA assignment, student submission, SFA review); apply 011 and 012 next,
and run full automated integration tests and confirm the required KTU/SFA
decisions before applying them to production.

Additional `@gcek.ac.in` Google Sign-In, onboarding, and admin migrations:
- `202612270001_block_email_change_outside_college.sql` (blocks changing email outside `@gcek.ac.in`)
- `202612270002_college_signup_hook.sql` (Before User Created Auth hook restricting sign-ups to `@gcek.ac.in`)
- `202612280001_onboarding.sql` (`faculty_requests`, `register_student`, `request_faculty`, `decide_faculty_request`, `assign_batch_advisor`)
- `202612290001_admin_delete_account.sql` (administrator account deletion RPC)
- `202612300001_faculty_request_details.sql` & `202612300002_faculty_request_without_phone.sql` (faculty advisor name/designation details)
- `202612300003_multi_sfa_per_batch.sql` (allows multiple active SFAs per student/batch, adds `remove_student_sfa`, auto-assigns all approved active batch advisors, and backfills existing students)

Verification scripts: `verify_rls_and_rules.sql`, `tests/email_change.sql`, and `tests/signup_hook.sql` (see `docs/google-signin.md` for Auth Hook setup order).
Migration 005 adds the submission points columns,
the `student_group_points` view, the four-argument `review_submission`
function, the thresholds for all categories and the activity list. It replaces
the notes below about unseeded activity heads and caps. To set up a test
student and SFA, edit and run `setup_accounts.sql`.

## SFA assignments

Apply `migrations/202612220002_sfa_assignments_and_access.sql` after the
initial foundation migration. Before assigning a student, create or promote
the target Auth user's profile to the `sfa` role as a trusted administrator.
Administrators then insert one `sfa_assignments` row for the student and SFA.
To reassign, set `ended_at` on the current row and insert a new row; old
assignment rows are retained and cannot be deleted by application users.
After migration 009, an administrator backend can call
`assign_student_sfa(student_id, sfa_profile_id)` to perform that reassignment
atomically. The operation is idempotent when the same SFA is already assigned.

SFA assignment records and student data are available to an SFA only for
their current assignments. Students retain read access to their own student
record. Only administrators can insert or change assignments and manage
student records.

## Activity groups and point rules

Apply `migrations/202612220003_activity_groups_heads_rules.sql` after the
assignment migration. It creates the three KTU activity groups and the
confirmed regular-student 40-point minimum/cap for each group. Administrators
can manage the group catalog, group limits, activity heads, point rules, and
rule options. Authenticated students and SFAs have read-only access to those
catalog tables.

The repository does not contain a verified list of activity heads or their
individual point values. Those rows are not seeded. Lateral-entry and PwD
group caps are also not seeded because the SFA confirmation tracked in
`docs/decisions.md` item 5 is still pending. Rule options can represent levels,
score bands, or role tiers; no such values are seeded until the handbook data
is confirmed.

## Student submissions

Apply `migrations/202612220004_student_submissions.sql` after the activity
catalog migration. Students can create and read their own submissions, and can
edit them while submitted or needing a fix. Editing a needs-fix submission
returns it to submitted. Students withdraw a pending submission by calling
`withdraw_submission(submission_id)`; this marks it withdrawn and preserves
its history. `withdrawn` is an additional terminal status needed to represent
the withdrawal request without deleting the audit trail.

Only an assigned SFA or administrator can call
`review_submission(submission_id, status, reason)`. It permits Submitted to
Approved, Rejected, or Needs Fix, and Approved to Revoked. Reasons are required
for Needs Fix, Rejected, and Revoked. Status changes and their actor/time are
recorded in `submission_decisions`; clients cannot update or delete that table.

The database accepts links on `drive.google.com` or `docs.google.com`, extracts
an ID from standard `/d/<id>` or `?id=<id>` sharing formats, and stores a
canonical Drive link plus the ID. It never fetches or stores file contents.
Submissions with a nonblank certificate ID are unique by normalized
certificate ID plus organiser. A date outside known student joining/graduation
dates is flagged on insert or when the activity date changes; it is not
blocked. If the student's study dates later change, existing flags are not
automatically recomputed until the submission is next updated.
