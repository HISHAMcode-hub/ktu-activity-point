# KTU Activity Point Management System

Web application for tracking, verifying, and reporting **KTU 2024 Scheme** activity points (B.Tech, B.Des, BBA, BCA). Students submit activities with Google Drive sharing links as evidence, Senior Faculty Advisors (SFAs) verify submissions and monitor class progress, and administrators manage SFA assignments.

> **Pilot notice:** The physical Activity Points File required by the KTU 2024 Handbook remains the official record for University academic auditors.

## Stack

- **Frontend / Server Actions:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS
- **Auth & Database:** Supabase (PostgreSQL, Auth, Row Level Security)
- **Hosting:** Vercel (free tier) + Supabase (free tier)
- **Evidence storage:** Google Drive sharing links only (Viewer access). No certificate files are uploaded or stored in this system.

## Roles

- **Student** (`/student`, `/student/submit`, `/student/submissions`, `/student/statement`): view progress per group, submit activities with Google Drive links, edit/resubmit `needs_fix` or pending claims, withdraw pending claims, and print a personal activity statement.
- **SFA** (`/sfa`, `/sfa/approved`, `/sfa/reports`, `/api/export/class-report`): review pending submissions for assigned students with search/group/head/date filters (`approved`, `needs_fix`, `rejected`), revoke previously approved submissions with a reason, view class progress and chase list, and export the class report as CSV.
- **Administrator** (`/admin`, `/admin/setup`, `/admin/accounts`): view system counts, assign/reassign students to active SFAs via the atomic `public.assign_student_sfa` RPC, manage departments and academic batches, link Auth profiles to student records, and update profile roles/active status.

There is no public sign-up. Accounts are provisioned by the administrator.

## Local setup

1. Install dependencies:
   ```bash
   npm ci
   ```
2. Copy `.env.example` to `.env.local` and set your Supabase project URL and **anon** key (never commit `.env.local` or put a service-role key in `NEXT_PUBLIC_*`):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
   ```
3. Set up the Supabase database by following [supabase/README.md](supabase/README.md):
   - Apply migrations in `supabase/migrations/` in filename order (`001` through `012`).
   - Promote the first administrator in the Supabase SQL Editor.
   - Optionally edit and run `supabase/setup_accounts.sql` to link test student/SFA Auth users.
4. Start the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Verification & CI

```bash
npm run lint
npx next typegen && npx tsc --noEmit
npm test -- --run
npm run build
```

GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs the same checks on every PR and push to `main` using placeholder env vars for the build.

## Deployment (Vercel + Supabase free tier)

1. Connect the repository to Vercel and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Project Settings → Environment Variables.
2. Apply all SQL migrations in `supabase/migrations/` (in filename order) to the production Supabase project before or alongside deploying `main`.
3. **Prevent Supabase free-tier pausing (keep-alive):** The workflow [.github/workflows/keep-alive.yml](.github/workflows/keep-alive.yml) sends a read-only PostgREST ping every 3 days (`cron: '0 6 */3 * *'`). Add these two **GitHub repository secrets** under *Settings → Secrets and variables → Actions*:
   - `SUPABASE_URL` — your Supabase project URL (e.g. `https://<project>.supabase.co`)
   - `SUPABASE_ANON_KEY` — your Supabase anon key (never the service-role key)

   You can trigger it once manually from the **Actions** tab (**Supabase keep-alive → Run workflow**) to confirm it returns HTTP `200`.
4. **Weekly database backup (optional, private repo only — NFR-8):** [.github/workflows/weekly-backup.yml](.github/workflows/weekly-backup.yml) is manual-only and refuses to run while the repository is public so student data is never uploaded as a public artifact. Once the repo is switched to **Private**, add the `SUPABASE_DB_URL` secret (Supabase Session Pooler URI) and uncomment the `schedule` trigger.
5. **SQL verification script:** Run [supabase/verify_rls_and_rules.sql](supabase/verify_rls_and_rules.sql) in the Supabase SQL Editor after applying migrations to verify RLS, helpers, triggers, caps, and `anon` isolation.

## Project docs

- [docs/SRS.md](docs/SRS.md) — Software Requirements Specification
- [docs/architecture.md](docs/architecture.md) — Architecture overview
- [docs/decisions.md](docs/decisions.md) — KTU 2024 handbook decisions & open questions
- [docs/dev-a-progress.md](docs/dev-a-progress.md) — Backend/database implementation progress
- [docs/dev-b-frontend.md](docs/dev-b-frontend.md) — Frontend handover notes
- [supabase/README.md](supabase/README.md) — Database setup and migration order
