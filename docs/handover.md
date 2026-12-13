# Handover guide

Fill this in as you build. Whoever maintains the system after the original developer graduates should be able to run it using only this file and the other docs.

## 1. What this system is
One paragraph, plus links to [SRS.md](SRS.md) and [architecture.md](architecture.md).

## 2. Accounts and ownership
| Service | Purpose | Owner (name, email) | Recovery contact |
|---|---|---|---|
| GitHub | Source code | | |
| Vercel | App hosting | | |
| Supabase | Database and auth | | |
| Domain / DNS (if any) | | | |

Do not store passwords here. Use a password manager owned by the college.

## 3. Run it locally
1. Prerequisites (Node version, git).
2. Clone and install.
3. Environment variables: list the names only, never the values. Say where the values are kept.
4. Start the dev server.

## 4. Deploy
How a change gets from the repository to production. Where to look when a deployment fails.

## 5. Database
- Where the versioned SQL scripts live and in what order they run.
- How to add a new rule or activity head (through data, not code).
- How to create student and SFA accounts, and how to bulk import.

## 6. Routine tasks
| Task | How often | How |
|---|---|---|
| Keep-alive check | Every 3 days (automated) | Confirm the job is still running |
| Weekly export | Weekly | Where the backup is stored; who checks it |
| Semester consolidation | Each semester | Which report to run and how to enter it on the KTU portal |
| Rule updates | When KTU revises | Which tables to edit; confirm with the SFA first |

## 7. Backup and restore
Where backups are stored and the exact steps to restore from one. Test this at least once before relying on it.

## 8. Known issues and risks
Link to the risks in the SRS and add anything found while building.

## 9. Contacts
SFA, college IT, previous developer.
