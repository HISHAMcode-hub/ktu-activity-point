# ADR 0002: Supabase free tier with no separate backend server

Status: Accepted · Date: 2026-12-13

## Context
The project is a one-class pilot (about 75 students) built by one student developer with no budget. A separate backend server would add hosting cost and more code to maintain.

## Decision
Use Next.js on Vercel and Supabase (PostgreSQL and Auth) on free tiers. Access control is enforced by Row Level Security on every table. Service-role credentials are used only in server code and never in the frontend.

## Consequences
- Free to run and fast to build; less code to hand over.
- Security depends on correct RLS policies, so every table needs policies and tests.
- Free tier pauses after a week of inactivity (keep-alive job needed), has no automatic backups (weekly export needed) and has no uptime guarantee. The paper file stays official during the pilot.
- Upgrade path: Supabase Pro, with no code change.
- If an organisation forbids hosted Supabase, replace it with self-hosted Postgres plus a separate API layer.
