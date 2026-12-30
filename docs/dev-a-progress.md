# Dev A implementation progress

Updated: 2026-12-27 (final polish: /admin/rules, /admin filters, user guide, cleanup)

## Repository state

- Branch: `dev-a`, synced from `origin/main` (`35d41bf`, PRs #19–#25) plus
  onboarding date helper text (`18e82f8`).
- Removed stray PR #12 artifacts (`ktu-fix.patch`,
  `reference/dev-b-frontend-part2.zip`).
- Added `docs/user-guide.md` (shareable Student & SFA quick-start guide),
  refreshed `README.md` and `supabase/README.md` to reflect all live routes and
  migrations through `202612300002_faculty_request_without_phone.sql`.
- Added `/admin/rules` (`app/admin/rules/page.tsx`,
  `components/AdminRulesManager.tsx`, `updateActivityHead` /
  `updateGroupPointLimit` in `app/admin/actions.ts`) to toggle activity heads
  and update caps/group limits under existing admin RLS once SFA decisions
  #4 and #5 are settled.
- Added search, batch, assignment, and account-status filters to `/admin`
  (`components/AdminAssignmentsTable.tsx`).
- Added migration `202612300003_multi_sfa_per_batch.sql` allowing multiple
  active SFAs per student/batch (with backfill to all approved active batch
  advisors), updated `/admin` to display/add/remove multiple SFA chips, added
  short `KTU registration number (KNR)` hint on onboarding/admin forms, and
  labelled unlinked student accounts as `Unregistered` in `/admin/accounts`.
- Recorded confirmed decisions #4 (`2.12` active max 30, `2.21` active max 5)
  and #5 (`lateral` 30/30, `pwd` 20/20) applied via `/admin/rules`, and updated
  `docs/decisions.md` and `supabase/verify_rls_and_rules.sql` to match.
- Migrations `001`–`012` are verified via `verify_rls_and_rules.sql`
  (`10/10 PASS`) and the 3-day `keep-alive.yml` GitHub Actions workflow runs
  green.
- No production Supabase project was contacted. No local `psql`, `pg_ctl`,
  Docker/Podman CLI, or Supabase CLI is available to execute migrations locally;
  migrations 006–010 were applied and smoke-tested manually on a development
  Supabase project.

## Implemented

- Migration 006 corrects unresolved lateral/PwD caps to SQL `NULL`, corrects
  swimming head 1.21's student maximum to 10, disables heads 2.12 and 2.21
  pending group-placement confirmation, and adds documented shared cap buckets.
  The score view applies each head cap, each shared bucket cap, then the group
  cap. Unknown category caps remain unknown in reports and exports.
- Migration 007 applies configured unit limits and remaining per-head capacity
  across a student's already approved submissions for the same head. It rejects
  approvals for inactive heads and validates a tiered option against the point
  rule for the submitted head inside the review RPC. The SFA queue preview uses
  the same maximum calculation, including previously approved units and points,
  and disables approval when the head is inactive or has no usable rule.
- Pure scoring helpers and tests cover unit and head caps, prior approvals,
  option scores, missing rules, shared buckets, group caps, inactive buckets,
  and unknown caps. Reporting assembly tests cover complete, incomplete, and
  unresolved-cap totals.
- Migration 008 hardens submission writes: new rows must start submitted with
  no awarded points, inactive heads reject submissions, student status changes
  are limited to the existing needs-fix resubmission transition, and scoring
  fields require the review RPC. Student reads/writes now require an active
  profile; SFA reads require an active assigned SFA. Decision history is
  append-only while permitting only the FK detachment needed when a submission
  is deleted.
- Migration 009 adds atomic, idempotent SFA reassignment. A server action
  validates identifiers and calls the database RPC; RLS/RPC role checks remain
  authoritative. Auth account creation still requires trusted Supabase Auth
  administration and no service-role secret is added to the app.
- Added `getMyStatement()` for a student's progress summary and per-activity
  status/awarded-points ledger, `getChaseReport()` that does not treat unknown
  caps as confirmed deficits, and RLS-scoped pending review counts.
- Review and withdraw server actions validate IDs and authentication, and
  revalidate affected student, SFA, and report routes. Login and sign-out use
  Next navigation instead of full-page location assignment.
- Added minimal administrator dashboard: routed `administrator` to `/admin` in
  `app/page.tsx`, added `app/admin/layout.tsx` (`AppShell` + `RoleGate`),
  added `app/admin/page.tsx` protected with `requireRole("administrator")`
  displaying overview counts (total students, active SFAs, students without an
  active SFA, total/pending/approved submissions) and the student & SFA
  assignment table using flat RLS-scoped queries, and added
  `components/AdminSfaAssignmentControl.tsx` reusing the existing
  `assignStudentSfa` server action.
- Added `"/admin/:path*"` to `proxy.ts` matcher so admin requests refresh the
  session cookie and redirect signed-out visitors to `/login`.
- Added non-PII server error logging in `lib/auth.ts` (`getProfile`) so auth,
  RLS, or inactive-profile failures surface instead of silently returning `null`.
- Fixed migration 006 (`202612230001_scoring_integrity_and_shared_caps.sql`)
  to drop the actual Postgres-generated `group_point_limits_check` constraint
  (`if exists`) and `group_point_limits_cap_points_check` (`if exists`) before
  re-adding `group_point_limits_cap_points_check`.
- Added migration 010 (`202612240001_fix_profiles_rls_recursion.sql`) with
  `SECURITY DEFINER` helper `public.is_active_profile()`, updating the
  active-student RLS policies from migration 008 to break the `42P17`
  `profiles -> students -> profiles` recursion cycle.
- Wrapped per-request dynamic bodies (`await connection()`) in local `<Suspense>`
  boundaries inside `app/admin/page.tsx`, `app/student/page.tsx`,
  `app/student/submit/page.tsx`, `app/student/submissions/page.tsx`,
  `app/sfa/page.tsx`, and `app/sfa/reports/page.tsx` to resolve Next.js 16.5.1
  `blocking-prerender-dynamic` warnings while keeping `PageHeader` static where
  possible.
- Audited the official KTU 2024 Scheme Activity Points Handbook PDF (pp. 1–18):
  updated `docs/decisions.md` with exact page citations (confirming items 1, 2,
  3, 19, 21; documenting the real Table 1 vs Table 2 conflict for 2.12/2.21,
  unconfirmed lateral/PwD caps, 3.17 copy-paste typo, and 2.19 `L5` typo).
  Added migration 011 (`202612250001_handbook_shared_cap_buckets.sql`) for the
  three missing unambiguous Table 2 merged-cap buckets (`g1_nss_ncc` 40,
  `g1_health_safety` 10, `g2_workshop_poster` 15).
- Implemented SRS workflow gaps:
  - Student edit & resubmit flow (`FR-6`): `updateSubmission` action in
    `app/student/submit/actions.ts`, reusable `initialValues`/`submissionId`
    support in `components/SubmissionForm.tsx`,
    `app/student/submissions/[id]/edit/page.tsx`, and edit links in
    `app/student/submissions/page.tsx`.
  - SFA revoke approved points (`FR-10`): allowed `"revoked"` in
    `lib/action-validation.ts` and `app/sfa/actions.ts`, added
    `components/ApprovedList.tsx`, `app/sfa/approved/page.tsx`, and the
    `Approved` nav link in `app/sfa/layout.tsx`.
  - SFA chase list (`FR-18`): surfaced `selectChaseRows(rows)` on
    `app/sfa/reports/page.tsx` without flagging unknown caps as deficits.
- Added `.github/workflows/keep-alive.yml` (3-day read-only PostgREST ping
  using `SUPABASE_URL` and `SUPABASE_ANON_KEY` GitHub Secrets) to prevent
  Supabase free-tier pausing (`NFR-7`), and replaced the default `README.md`
  with full setup, deployment, and keep-alive documentation.
- Added migration contract tests for migrations 010 and 011 in
  `lib/review-migration.test.ts` and updated `lib/action-validation.test.ts`
  for `"revoked"`.
- Completed Options A, B, and C:
  - **Option A — Admin management UI (`FR-22`):** added actions in
    `app/admin/actions.ts`, `/admin/setup` (`components/AdminSetupForms.tsx`),
    and `/admin/accounts` (`components/AdminAccountsManager.tsx`) for managing
    departments, academic batches, student records, profile roles, and
    active/inactive flags under existing admin RLS (with self-lockout guards).
  - **Option B — SFA filters (`FR-9`) & Student statement (`FR-16`):** added
    group/head/date filters to `components/PendingQueue.tsx` (selecting
    `activity_groups(code, name)` in `app/sfa/page.tsx`) and built printable
    `/student/statement` (`components/PrintButton.tsx`) backed by the existing
    `getMyStatement()` helper.
  - **Option C — Backup & SQL verification (`NFR-8`):** added
    `.github/workflows/weekly-backup.yml` (manual-only with fail-closed
    private-repo guard; uncomment `schedule` and add `SUPABASE_DB_URL` once
    repo is switched to Private) and read-only
    `supabase/verify_rls_and_rules.sql` checking RLS, `SECURITY DEFINER`
    helpers, triggers, unresolved-rule safeguards, cap buckets, and `anon`
    isolation. All 10 SQL checks returned `PASS` in the dev Supabase SQL
    Editor.
- Updated Supabase migration/setup guidance and retained explicit decision
  blockers.

## Verification

- `npm test -- --run`: 36 tests passed across 5 files.
- `npm run lint`: passed with no errors or warnings.
- `npx next typegen && npx tsc --noEmit`: passed.
- `git diff --check`: passed.
- A prior `npm run build` could not fetch Geist fonts from Google Fonts in the
  restricted network environment. No build retry was made because it would
  repeat the same network-dependent step.
- Manual development Supabase + browser smoke test passed (3 users: admin,
  student, SFA): applied migrations 006–010, loaded `/admin`, assigned an SFA
  to a student from `/admin`, submitted a sample activity from `/student`, and
  located and reviewed the submission on `/sfa`.
- Remaining database tests (not yet automated): full SQL integration tests for
  RLS isolation, reassignment history (`ended_at`), non-admin access blocks on
  `/admin`, inactive-profile lockouts, transition guards, history immutability,
  and cap calculations in a disposable PostgreSQL/Supabase environment.

## Remaining blockers and isolated uncertainty

- Confirm the official source and handbook precedence for heads 2.12 and 2.21
  (decision 4), and the lateral/PwD group caps (decision 5). Until then those
  heads are inactive and category totals display unknown.
- Shared and group caps affect aggregate counted points. Decision 16 must
  confirm which submissions consume those caps before the app can assign
  definitive counted points to individual ledger rows. The activity ledger
  therefore displays awarded points, not cap-allocated points.
- Confirm same-event conflict semantics (decision 17), rule versioning (18),
  semester and portal format (6–7), and approved skilling courses (9–10) before
  implementing those dependent behaviours.
- The seeded 3.17 rule has no verified `max_units_per_student`; its optional
  unit limit remains unset until an authoritative value is provided.
- The minimal admin overview and SFA reassignment dashboard (`/admin`) is now
  implemented, reusing `assignStudentSfa`. Auth user creation/invitation, bulk
  student import, and broader admin workflows still need Auth lifecycle and
  product requirements; no service-role credential is available or appropriate
  in this client app.
- Exercise migrations 001–010 in a disposable PostgreSQL/Supabase environment
  and add automated integration tests for RLS, transition guards, history
  immutability, cap calculations, and assignment concurrency before production
  use.
- Known dev-only Next.js 16.5.1 overlay: redirecting from `/` to `/admin`
  inside `<Suspense>` can occasionally trigger a `Performance.measure` negative
  timestamp `TypeError` (`Home [Prerender]`). It only affects `next dev`
  telemetry and not production builds or app actions.
- Official KTU rule provenance, backup operator/location, and portal deadlines
  are still absent from the repository.
