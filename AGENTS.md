<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
## Project: KTU Activity Point Management System

### Architecture & Constraints
- **Scope:** KTU 2024 Scheme only (~75-student pilot, SFAs, administrators). Physical Activity Points File remains the official record.
- **Stack:** Next.js (App Router + Server Actions) + TypeScript + Supabase Auth/PostgreSQL + RLS + Vercel free tier.
- **Evidence:** Google Drive sharing links only. No certificate file uploads, no Cloudflare R2, no separate object storage.
- **No separate backend:** Do not introduce Express or a standalone API server.
- **Auth & Roles:** `student`, `sfa`, `administrator`. No public signup; initial admin is bootstrapped via Supabase Dashboard/SQL Editor (`supabase/README.md`). Never bypass RLS or expose a service-role key to the client.
- **Rules & Policy:** Preserve existing seeded activity groups, heads, caps, and point rules. Do not invent or reinterpret unresolved KTU 2024 handbook rules (e.g., lateral/PwD group-cap interpretations, heads 2.12/2.21, cap-aware SFA suggestions) without explicit approval.

### Collaboration & Branching (One Shared Repo)
- **Branches:**
  - `main`: Shared integrated branch.
  - `dev-a`: Dev A's backend/database/logic branch (current owner).
  - Dev B uses individual feature branches merged into `main` (no permanent `dev-b` branch assumed).
- **Ownership:** Dev A owns database migrations, auth/RBAC, RLS, submissions backend, Google Drive validation, scoring/caps, reporting logic, admin backend, server actions, RPCs, and related tests. Do not unnecessarily rewrite Dev B's frontend UI; coordinate on shared contracts/types.
- **Reuse existing code:** Backend migrations (`supabase/migrations/`), scoring/report helpers (`lib/report.ts`), `lib/auth.ts` (`getProfile`, `requireRole`), and `app/admin/actions.ts` (`assignStudentSfa` -> `public.assign_student_sfa` RPC) already exist. Inspect and reuse them; do not duplicate RPC logic.

### Working & Git Safety Rules
- **Inspect first:** Read existing docs (`README.md`, `docs/`, `supabase/README.md`, `docs/dev-a-progress.md`), `package.json`, and Next.js docs in `node_modules/next/dist/docs/` before editing.
- **Scope:** One logical task at a time. Before non-trivial edits, state which files you will touch and why.
- **Manual steps:** Whenever a step requires manual action from the user (e.g., running SQL in Supabase, checking RLS, setting env vars, or testing in the browser), stop, give the exact query/steps and expected result, and wait for confirmation before continuing.
- **Never:** Run `git reset --hard`, delete branches, force-push, blindly merge `main` into `dev-a`, commit unrelated changes, or discard the unexplained `package-lock.json` modification without approval.
- **Secrets:** Never ask for or print passwords or Supabase service-role keys.

### Verification & Check Commands
After meaningful changes, run the relevant scripts (check `package.json` first):
- `npm test -- --run` (unit + migration-source contract checks; does not execute SQL against live Postgres)
- `npm run lint`
- `npm run build` (note: Geist font fetch failures can be environmental/network-related—confirm before changing font config)

After each milestone, summarize: files changed, checks run/passed, remaining items, whether a commit on `dev-a` is appropriate, and update `docs/dev-a-progress.md`.
