# ADR 0003: External Google sign-in with the college domain enforced in the database

Status: Accepted · Date: 2026-12-27

## Context

Students must register themselves with their college Google account, because an administrator cannot onboard every student by hand (see `docs/auth-and-allocation.md`). The college IT office will not give us access to its Google Workspace, so the Google Cloud project cannot use the Internal audience, which would limit sign-in to college accounts.

## Decision

* The Google consent screen uses the External audience, with only the basic scopes `openid`, `email` and `profile`. No logo.
* The college email domain is enforced in the database by a Supabase before-user-created hook (`hook_allow_only_college_email`), which reads the allowed domains from the `allowed_email_domains` table.
* The `hd` hint sent to Google and the check on the sign-in screen are only conveniences. They are never relied on.
* Staff roles are not obtainable by signing up. They come from `staff_invites`, added by an administrator.

## Consequences

* Any Google account can reach Google's consent screen. A non-college account is rejected afterwards by the database and no user row is created.
* The hook is the single gatekeeper. It must be tested with hostile addresses (lookalike domains, `a@college@evil.com`, empty email) and must fail closed. Re-test it after every change.
* The app has to be set to In production so every student, not only listed test users, can sign in.
* The Google Cloud project belongs to whichever account created it. To survive graduation, it is created from a recoverable account and at least two owners are added (faculty advisor, co-developer). Owners are listed in `docs/handover.md`.
* If the college later grants Workspace access, the audience can be moved to Internal as an extra layer. The database check stays.
* Auditing: a periodic query lists any account in `auth.users` outside the allowed domains.
