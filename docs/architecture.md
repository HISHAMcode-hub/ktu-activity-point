# Architecture

Version 0.1 · matches SRS v0.1, section 8.

## Overview

No custom backend server. A Next.js app on Vercel talks directly to Supabase. Row Level Security (RLS) in PostgreSQL decides who can read and write each row. Certificates are never stored: only a clean Google Drive link is kept, and the server never fetches it.

```mermaid
flowchart TD
    S[Student] --> APP
    F[SFA] --> APP
    A[Administrator] --> APP

    subgraph V[Vercel - free tier]
        APP[Next.js app<br/>TypeScript, Tailwind, shadcn/ui]
        API[Server routes<br/>link check, exports]
        APP --> API
    end

    subgraph SB[Supabase - free tier]
        AUTH[Auth<br/>email and password]
        RLS[Row Level Security<br/>on every table]
        DATA[(Core data<br/>students, rules, submissions)]
        HIST[(Decision history<br/>append-only)]
        AUTH --> RLS
        RLS --> DATA
        RLS --> HIST
    end

    APP --> AUTH
    API --> RLS

    API -. stores link only .-> DRIVE[Google Drive<br/>student's own files]
    SB -. exports, manual entry .-> KTU[KTU portal]

    JOBS[Scheduled jobs<br/>keep-alive every 3 days<br/>weekly export] --> SB
    JOBS --> BACKUP[Backup location<br/>weekly database copy]
```

Dashed lines are things outside our control or done by hand.

## Components

| Component | Purpose | Notes |
|---|---|---|
| Next.js app | Screens for student, SFA and admin | Role-based routes; hiding a button is never security |
| Server routes | Drive link validation, report and CSV/Excel exports | Never uses the service-role key in the browser |
| Supabase Auth | Sign-in | No public sign-up; admin creates accounts |
| PostgreSQL + RLS | All data and access control | NFR-1, NFR-2 |
| Decision history | Append-only record of every SFA decision | FR-12; no updates or deletes |
| Scheduled jobs | Keep-alive and weekly export | Free tier pauses after a week and has no backups |
| Paper file | Official record during the pilot | Not shown in the system |

## Key rules the design must respect

1. Points come only from approved submissions. Counted points are calculated from approved records (per-head maximum first, then group cap), not typed in.
2. Rules live in tables, never in code (NFR-14).
3. Every schema change is a versioned SQL migration (NFR-15).
4. Service-role keys never reach frontend code (NFR-3).

## Free-tier limits that matter

- Database pauses after one week of inactivity.
- No automatic backups.
- 500 MB database cap (far above the ~3,000 small records expected).
- No uptime guarantee.
