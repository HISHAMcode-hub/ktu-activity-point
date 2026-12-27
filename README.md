# KTU Activity Point Management System

Web application for tracking, verifying, and reporting **KTU 2024 Scheme** activity points (B.Tech, B.Des, BBA, BCA). Students sign in with their `@gcek.ac.in` Google account and submit activities using Google Drive sharing links; Senior Faculty Advisors (SFAs) verify submissions and monitor class progress; administrators manage batches, accounts, faculty advisor requests, assignments, and activity rules.

> **Pilot notice:** The physical Activity Points File required by the KTU 2024 Handbook remains the official record for University academic auditors.

## Stack

- **Frontend / Server Actions:** Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS
- **Auth & Database:** Supabase (PostgreSQL, Google OAuth, Auth Hooks, Row Level Security)
- **Hosting:** Vercel (free tier) + Supabase (free tier)
- **Evidence storage:** Google Drive sharing links only (Viewer access). No certificate files are uploaded or stored.

## Roles & routes

- **Sign-in & Onboarding:** `/login` (Google Sign-In `@gcek.ac.in` + One Tap + collapsible password login), `/onboarding` (one-time student registration & faculty advisor request), `/privacy`, `/auth/callback`, `/auth/signout` (POST only).
- **Student:** `/student`, `/student/submit`, `/student/submissions`, `/student/submissions/[id]/edit`, `/student/statement` (printable).
- **SFA:** `/sfa` (pending queue with search/group/head/date filters), `/sfa/approved` (revoke approved claims with reason), `/sfa/students` & `/sfa/students/[id]`, `/sfa/reports` (chase list, class report, CSV export at `/api/export/class-report`).
- **Administrator:** `/admin` (overview counts, filters, assign/reassign SFAs), `/admin/setup` (departments & batches), `/admin/accounts` (roles, active flags, student records, account deletion), `/admin/faculty` (approve/reject faculty advisor requests), `/admin/rules` (group point limits & activity head caps/status).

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
3. Set up the Supabase database by following [supabase/README.md](supabase/README.md) and Google Sign-In by following [docs/google-signin.md](docs/google-signin.md).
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
2. Apply all SQL migrations in `supabase/migrations/` (in filename order) to the production Supabase project.
3. **Prevent Supabase free-tier pausing (keep-alive):** [.github/workflows/keep-alive.yml](.github/workflows/keep-alive.yml) calls `POST /rest/v1/rpc/keep_alive` every 3 days (`cron: '0 6 */3 * *'`). Add these two **GitHub repository secrets**:
   - `SUPABASE_URL` — your Supabase project URL
   - `SUPABASE_ANON_KEY` — your Supabase anon key (never the service-role key)
4. **Weekly database backup (private repo only — NFR-8):** [.github/workflows/weekly-backup.yml](.github/workflows/weekly-backup.yml) is manual-only and refuses to run while the repo is public. Once the repo is set to **Private**, add `SUPABASE_DB_URL` (Supabase Session Pooler URI) and uncomment the `schedule` trigger.
5. **SQL verification:** run [supabase/verify_rls_and_rules.sql](supabase/verify_rls_and_rules.sql) (10 checks) plus [supabase/tests/email_change.sql](supabase/tests/email_change.sql) and [supabase/tests/signup_hook.sql](supabase/tests/signup_hook.sql) in the Supabase SQL Editor.

## Project docs

- [docs/user-guide.md](docs/user-guide.md) — ready-to-share Student & SFA quick-start guide
- [docs/google-signin.md](docs/google-signin.md) — Google Cloud & Supabase OAuth setup
- [docs/SRS.md](docs/SRS.md) — Software Requirements Specification
- [docs/architecture.md](docs/architecture.md) — Architecture overview
- [docs/decisions.md](docs/decisions.md) — KTU 2024 handbook decisions & open questions
- [docs/dev-a-progress.md](docs/dev-a-progress.md) — Backend/database implementation progress
- [supabase/README.md](supabase/README.md) — Database setup and migration order
