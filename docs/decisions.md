# Decisions log

Status values: **Pending**, **Decided**, **Dropped**. When an item is decided, fill in the Answer and Date columns and update the SRS in the same commit.

References below cite the official *APJ Abdul Kalam Technological University Activity Points Handbook – 2024 Scheme* (printed page numbers `p. 1`–`p. 18`).

| # | Decision needed | Linked to | Priority | Status | Answer | Date |
|---|---|---|---|---|---|---|
| 1 | Which batches will use the system? Are any on an older scheme with different rules? (SRS covers the 2024 Scheme only.) | Section 4 | High | Decided | Handbook covers the **2024 Scheme** for B.Tech, B.Des, BBA, and BCA (cover, p. 2). Pilot scope stays 2024 Scheme only. | 2026-12-25 |
| 2 | Must auditors see physical originals, or are digital copies accepted? (Design assumes the paper file stays official.) | Section 6 | High | Decided | Every student must maintain a personal **Activity Points File** with all documentary proofs and submit it to the SFA at the end of every semester; documentation must be authenticated by the SFA and retained for University Academic Auditors (p. 2; p. 18, rule viii). | 2026-12-25 |
| 3 | What does the SFA check on a certificate today (name, date, issuer, level, signature)? The review screen is built around this checklist. | FR-9, FR-11 | High | Decided | Table 2 (pp. 3–16) specifies the documentary evidence and issuing authority for each head; General Guidelines (p. 17) require verifying merit of participation, level of achievement, compliance with certification, period-of-study eligibility, and non-duplication of participation+winning for the same event. | 2026-12-25 |
| 4 | Summary table on page 1 of the handbook and Table 2 disagree on group placement (for example Union and Club activities: Group I vs Group II, items 2.12 and 2.21). Which governs the group minimums? | Section 4 | High | Pending | **Handbook conflict confirmed:** Summary table (p. 1, Sl. No. 3) lists "Union/Club Activities" under Group I, whereas Table 2 (pp. 8–9) places both **2.12** (College Union members, max 30) and **2.21** (Hobby Clubs, shared 10-pt cap with **2.20**) under **Group II**. Heads 2.12 and 2.21 remain inactive pending SFA/University confirmation of Table 2 precedence. | 2026-12-25 |
| 5 | Do the lateral entry (30) and PwD (20) group caps work the same way as the 40-point cap? | Section 4, FR-13 | Medium | Pending | Handbook p. 2 confirms **minimums** (Regular: 120 total / 40 per group; B.Tech Lateral Entry: 90 / 30 per group; PwD: 60 / 20 per group). Table 2 right margin lists 40 points max per group; it does **not** explicitly state whether Lateral/PwD cap at 30/20 or 40. `cap_points` stays `NULL` in DB until SFA confirms. | 2026-12-25 |
| 6 | Which semester does an activity count under for the KTU portal summary: semester of the activity date or semester of submission? | FR-20 | High | Pending | Handbook (pp. 2, 18) says colleges consolidate every semester and upload within the prescribed period, without specifying date vs submission semester. | |
| 7 | What fields and format does the KTU portal need for the semester upload, and what are the deadlines? | FR-20 | Medium | Pending | Not specified in the handbook; confirm with college/SFA. | |
| 8 | Do students have official college email addresses, or will they sign in with personal ones? | FR-1 | Medium | Pending | Not a handbook item; confirm with college IT/SFA. | |
| 9 | Where can the approved skilling course list be obtained, and how often does it change? | FR-23 | Low | Pending | Handbook p. 16 (item 3.17) states KTU publishes the approved list separately (KTU + K-DISC, Govt agencies, SWAYAM/NPTEL, Spoken Tutorial IIT Bombay approved by BoS/Academic Council). Confirm publication URL/cadence. | 2026-12-25 |
| 10 | Handbook apparent typos (evidence column in item 3.17, "L5" in item 2.19). Confirm intended values before configuring those rules. | Section 4 | Medium | Pending | **Both confirmed in PDF:** (a) **3.17** (p. 16) repeats "Certificates issued by the Hackathon Organizing Authority" above the real platform/organization + approved-list + duration requirement (clearly a copy-paste typo; treat the second paragraph as authoritative). (b) **2.19** (p. 9) literally prints `"L1-10 Points, L2-15 Points, L5-20 Points."` — confirm with KTU/SFA whether `L5` means `L3`. | 2026-12-25 |
| 11 | Who takes over maintenance and hosting after the developer graduates, and who owns the hosting accounts? | Section 9 | Medium | Pending | | |
| 12 | Will paid hosting ever be possible if the system expands beyond the pilot? | Section 8 | Low | Pending | | |
| 13 | Can a student see their own category (regular, lateral entry, PwD), or only a complete/incomplete indicator per group? | FR-3, FR-16 | Medium | Pending | | |
| 14 | Status flow gaps: does Needs fix return to Submitted after the student edits? Is Withdrawn a status? Can a student resubmit after Rejected or Revoked? | FR-6, FR-10 | High | Pending | `needs_fix` returning to `submitted` and `withdrawn` status are implemented. Handbook p. 17 rule vii cancels points for fake/fraudulent documents; resubmission policy after Rejected/Revoked still needs SFA confirmation. | 2026-12-25 |
| 15 | Duplicate detection for certificates without an ID: use the Drive file ID, or student + head + event + date? | FR-7 | Medium | Pending | | |
| 16 | Capping order (per-head maximum first, then group cap), which submissions count first, and whether counted points are calculated in a database view rather than stored. | FR-13 | High | Pending | Per-head → shared-bucket → group-cap order is implemented in the `student_group_points` view. Exact allocation order for individual ledger rows still needs SFA confirmation. | 2026-12-25 |
| 17 | How to identify "the same event" for participation-vs-winning conflicts: an event field, or an SFA action that links submissions? | FR-15 | Medium | Pending | Handbook p. 17 rule i confirms participation + winning cannot be combined for the same event and only the highest level counts (e.g., college + state → state only). System mechanism for linking the same event still needs confirmation. | 2026-12-25 |
| 18 | Rule versioning by scheme and academic year, and recording which rule version each approval used. | Section 4, item 1 | High | Pending | Handbook p. 18 notes future revisions will be introduced with Academic Council approval. | 2026-12-25 |
| 19 | Join date and expected graduation date on the student record (lateral entry starts in year 2). | FR-8 | Medium | Decided | Handbook p. 17 rule vi confirms only activities completed during the period of study are eligible. `joining_date` and `expected_graduation_date` are stored on `public.students` and flagged on submissions. | 2026-12-25 |
| 20 | First login and password reset for admin-created accounts. | FR-1, item 8 | Medium | Pending | | |
| 21 | Reassigning students when an SFA changes, with history kept. | FR-2 | Low | Decided | Implemented atomically via `public.assign_student_sfa` RPC (migration `009`), ending previous rows with `ended_at` rather than deleting history. | 2026-12-25 |
| 22 | Data protection under the DPDP Act, 2023: purpose, retention, who can export the PwD flag. | NFR-5 | Medium | Pending | | |
| 23 | Who runs the weekly backup, where it is stored, and whether it is automated. | NFR-8 | Medium | Pending | | |

## Additional Table 2 audit notes (2026-12-25)

Cross-checking `supabase/migrations/202612220005` and `202612230001` against Table 2 (pp. 3–16) found three merged-cap cells missing from `activity_point_cap_buckets` — added in migration `202612250001_handbook_shared_cap_buckets.sql` (011):

- **`g1_nss_ncc`** (`1.11`–`1.19`, pp. 4–5): shared maximum **40 points**.
- **`g1_health_safety`** (`1.20`–`1.21`, p. 6): shared maximum **10 points**. *(Note: `1.21` Basic Swimming lists `5 Points` fixed; its individual `max_points_per_student` remains `10` from migration `006` pending SFA confirmation.)*
- **`g2_workshop_poster`** (`2.5`–`2.6`, p. 7): shared maximum **15 points**.

Also confirmed in Table 2:
- Unnumbered row after `3.11` ("Innovative Technologies Adopted by Industry", 40 points, p. 14) matches seeded code `3.11A`.
- Item `3.17` (p. 16) awards **1 point/hour** with head cap **40 points** (so `40` hours reaches the maximum).
