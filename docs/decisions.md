# Decisions log

Status values: **Pending**, **Decided**, **Dropped**. When an item is decided, fill in the Answer and Date columns and update the SRS in the same commit.

Priority: settle items 1 to 4 and 6 first. They change the data model.

| # | Decision needed | Linked to | Priority | Status | Answer | Date |
|---|---|---|---|---|---|---|
| 1 | Which batches will use the system? Are any on an older scheme with different rules? (SRS covers the 2024 Scheme only.) | Section 4 | High | Pending | | |
| 2 | Must auditors see physical originals, or are digital copies accepted? (Design assumes the paper file stays official.) | Section 6 | High | Pending | | |
| 3 | What does the SFA check on a certificate today (name, date, issuer, level, signature)? The review screen is built around this checklist. | FR-9, FR-11 | High | Pending | | |
| 4 | Summary table on page 1 of the handbook and Table 2 disagree on group placement (for example Union and Club activities: Group I vs Group II, items 2.12 and 2.21). Which governs the group minimums? | Section 4 | High | Pending | | |
| 5 | Do the lateral entry (30) and PwD (20) group caps work the same way as the 40-point cap? | Section 4, FR-13 | Medium | Pending | | |
| 6 | Which semester does an activity count under for the KTU portal summary: semester of the activity date or semester of submission? | FR-20 | High | Pending | | |
| 7 | What fields and format does the KTU portal need for the semester upload, and what are the deadlines? | FR-20 | Medium | Pending | | |
| 8 | Do students have official college email addresses, or will they sign in with personal ones? | FR-1 | Medium | Pending | | |
| 9 | Where can the approved skilling course list be obtained, and how often does it change? | FR-23 | Low | Pending | | |
| 10 | Handbook apparent typos (evidence column in item 3.17, "L5" in item 2.19). Confirm intended values before configuring those rules. | Section 4 | Medium | Pending | | |
| 11 | Who takes over maintenance and hosting after the developer graduates, and who owns the hosting accounts? | Section 9 | Medium | Pending | | |
| 12 | Will paid hosting ever be possible if the system expands beyond the pilot? | Section 8 | Low | Pending | | |
| 13 | Can a student see their own category (regular, lateral entry, PwD), or only a complete/incomplete indicator per group? | FR-3, FR-16 | Medium | Pending | | |
| 14 | Status flow gaps: does Needs fix return to Submitted after the student edits? Is Withdrawn a status? Can a student resubmit after Rejected or Revoked? | FR-6, FR-10 | High | Pending | | |
| 15 | Duplicate detection for certificates without an ID: use the Drive file ID, or student + head + event + date? | FR-7 | Medium | Pending | | |
| 16 | Capping order (per-head maximum first, then group cap), which submissions count first, and whether counted points are calculated in a database view rather than stored. | FR-13 | High | Pending | | |
| 17 | How to identify "the same event" for participation-vs-winning conflicts: an event field, or an SFA action that links submissions? | FR-15 | Medium | Pending | | |
| 18 | Rule versioning by scheme and academic year, and recording which rule version each approval used. | Section 4, item 1 | High | Pending | | |
| 19 | Join date and expected graduation date on the student record (lateral entry starts in year 2). | FR-8 | Medium | Pending | | |
| 20 | First login and password reset for admin-created accounts. | FR-1, item 8 | Medium | Pending | | |
| 21 | Reassigning students when an SFA changes, with history kept. | FR-2 | Low | Pending | | |
| 22 | Data protection under the DPDP Act, 2023: purpose, retention, who can export the PwD flag. | NFR-5 | Medium | Pending | | |
| 23 | Who runs the weekly backup, where it is stored, and whether it is automated. | NFR-8 | Medium | Pending | | |
