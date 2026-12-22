# Dev B front end: what is here and how it connects

Status: screens built against mock data. Nothing is saved. Written by Dev B, December 2026.

## What exists

| Area | Files | Requirement |
|---|---|---|
| Drive link check (with 16 tests) | `lib/drive-link.ts`, `lib/drive-link.test.ts` | FR-5, NFR-4 |
| App shell, role navigation | `components/layout/AppShell.tsx`, `app/student/layout.tsx`, `app/sfa/layout.tsx` | NFR-12 |
| Shared components | `components/ui/` (StatusBadge, ProgressBar, PageHeader, EmptyState) | NFR-12 |
| Sign-in screen (UI only) | `app/login/`, `components/LoginForm.tsx` | FR-1 |
| Student dashboard, new submission, my submissions | `app/student/`, `components/SubmissionForm.tsx` | FR-4, FR-16 |
| SFA pending queue and review | `app/sfa/page.tsx`, `components/PendingQueue.tsx` | FR-9, FR-10 |
| Class report, chase list, CSV export | `app/sfa/reports/`, `app/api/export/class-report/`, `lib/csv.ts` | FR-17, FR-18, FR-21 |
| Friendly error wording | `lib/errors.ts` | all |
| Mock data layer | `lib/data/` | contract with Dev A |
| CI and PR template | `.github/` | working agreements |

## Not built yet

Edit and withdraw screens, history timeline, SFA revoke screen, pending report, semester consolidation, print layout, Excel export, all administration screens, password reset, error pages.

## What Dev A must provide so this can use real data

1. Generated database types in `types/`. Replace `types/domain.ts` imports with them.
2. Final data function signatures. Change only `lib/data/index.ts` and `lib/data/mock.ts`.
3. Error codes (see `lib/errors.ts`): `duplicate_claim`, `out_of_period`, `invalid_link`, `invalid_transition`, `not_allowed`, `reason_required`.
4. Server actions for `submitActivity`, `decideSubmission`, `revokeSubmission`. Look for `TODO(Dev A)` comments in the code.
5. The real activity heads and levels (replace `lib/options.ts`).
6. A server-side re-check of the Drive link. The browser check is only friendly feedback.

## Things to remember when real data arrives

- With Cache Components on, anything that reads the signed-in user (cookies, session) must be dynamic. Wrap such parts in `<Suspense>` or the build fails. The CSV export is currently prerendered and cached because it uses mock data. It must become dynamic and check the role before returning real data.
- `AppShell` shows a demo banner. Remove it when saving works.
- The mock progress in `lib/data/mock.ts` is not the real calculation. The real one (per-head maximum, then group cap) lives in the database (FR-13).
- Decision 13 (can students see their own category) is pending. The student dashboard does not show the category.

## Checks that pass

`npm run lint`, `npx tsc --noEmit`, `npm test` (16 tests) and `npm run build` (with `cacheComponents` and `partialPrefetching` on, as in `next.config.ts`).
