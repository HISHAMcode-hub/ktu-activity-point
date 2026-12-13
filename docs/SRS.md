# Software Requirements Specification: KTU Activity Point Management System

Draft v0.1 · 12 December 2026 · Author: Hisham · Status: for review with the Senior Faculty Advisor (SFA)

## 1. Purpose and scope

This document states what the Activity Point Management System must do, for whom, and under which rules. It is written before any code, and every later design decision should trace back to it.

The system is a web application for one engineering college affiliated with APJ Abdul Kalam Technological University (KTU), Kerala. It replaces paper certificate collection, spreadsheets and manual totalling with one digital workflow that helps the SFA collect, verify, track and report the activity points earned by students.

**In scope:** student submissions, SFA verification, point calculation against KTU rules, progress tracking, semester reports and exports, minimal administration.

**Out of scope for version 1:** AI features, automatic emails, multi-college use, direct integration with the KTU portal.

**Core principle:** points are never added merely because a submission exists. Only an SFA decision adds points, and every decision is kept in a history.

## 2. Current process (as reported)

- Students hand in certificates as paper copies in a physical file, and the SFA handles everything manually.
- The SFA checks the certificates, tallies the points and records them by hand.
- Verified points are entered on the KTU portal each semester.
- One SFA handles about 75 students. The biggest pain point is chasing students for missing certificates and points.

The KTU Activity Points Handbook (2024 Scheme) adds these institutional duties:

- Each student keeps a personal Activity Points File containing all proofs and submits it to the SFA at the end of every semester.
- The college verifies all supporting documents, consolidates points every semester and uploads the summary to the KTU portal within the prescribed period.
- All documentation is authenticated by the SFA and retained for the University's academic auditors.

## 3. Users and roles

### Student
- Signs in and sees their own profile and progress.
- Submits an activity with a link to the certificate file in their own Google Drive.
- Tracks the status of each submission, sees rejection or fix reasons, and corrects submissions that need fixing.
- Views approved points, per group, against the required minimum.

### Senior Faculty Advisor (SFA)
- Sees only the students assigned to them.
- Reviews the pending queue, opens each certificate link, and checks it against the details the student entered.
- Approves, rejects, or sends a submission back as "Needs fix", always with a reason where not approved.
- Confirms or adjusts the points within the rules.
- Can revoke previously approved points (for example, a fraudulent certificate), with a reason.
- Sees students with incomplete records and generates student-wise, class-wise and semester reports.

### Super Administrator (kept minimal)
- Manages student records, academic batches, departments and SFA assignments.
- Manages the activity categories and point rules (see section 4).
- Creates and disables accounts. There is no public sign-up.

The handbook calls the verifying role the Senior Faculty Advisor (SFA), so the system uses that term.

## 4. KTU rules the system must support (2024 Scheme)

The rules below come from the KTU Activity Points Handbook, 2024 Scheme. They must be stored as configurable data, never hardcoded, because KTU may revise them in later academic years.

### Requirements per student
- Regular students: 120 points, with at least 40 from each of the three Activity Groups.
- B.Tech lateral entry students: 90 points, with at least 30 from each group.
- Students with disabilities (PwD): 60 points, with at least 20 from each group.
- Points above a group's requirement do not count toward the total. For regular students this is confirmed: points above 40 in a group are not counted. The same logic is assumed for the lateral entry (30) and PwD (20) caps (see open items).
- Because of this, a student is complete when all three groups reach their threshold. The total adds no separate check.
- Activity points and credits are not part of SGPA or CGPA. Earning them is compulsory for the degree, and final semester results may be withheld until they are met.

### Rule patterns found in the activity table (Table 2)
- Points by level: college, zonal, state, national, international.
- Fixed points for an activity.
- Per-unit points: per event, per academic year, per semester, per blood donation, per hour of an approved course.
- Tiered by score band or role: for example test score bands, or member versus executive committee roles.
- A maximum per activity head, and in some places a maximum per section.

### General rules the system must enforce or help the SFA enforce
- Participation points and winning points cannot be combined for the same event. Only the highest level of achievement counts.
- No student may exceed the maximum for any head.
- Only activities done during the period of study count. Certificates from before joining the programme are not eligible.
- Fake or falsified documents lead to cancellation of the awarded points and disciplinary action.
- Skilling certificates count only for courses on the University's approved list, which is published separately and is not part of the handbook.

## 5. Functional requirements

### Accounts and access
- **FR-1:** Sign-in with email and password. Public sign-up is disabled, and accounts are created by the administrator, including bulk import from a student list.
- **FR-2:** Role-based access with three roles: student, SFA, administrator. A student sees only their own records. An SFA sees only assigned students.
- **FR-3:** Each student has a category (regular, lateral entry, PwD) used only to choose the correct thresholds. This flag is visible only to the administrator and the assigned SFA.

### Submission
- **FR-4:** A student creates a submission with: activity head, level or option, event or activity name, organizer, activity date, certificate ID number if the certificate has one, a short description, and a Google Drive link to the certificate file.
- **FR-5:** The system accepts only Google Drive links. It extracts the file ID and rebuilds a clean link itself, and it never fetches the student's URL.
- **FR-6:** A student can edit or withdraw a submission only while it is Submitted or Needs fix. Once approved, it is locked.
- **FR-7:** The system blocks duplicate claims, using certificate ID plus organizer when an ID is present, including across different students.
- **FR-8:** The system warns when the activity date falls outside the student's period of study.

### Verification
- **FR-9:** The SFA has a pending queue with search, filters (student, group, head, date) and quick approve, reject and needs-fix actions.
- **FR-10:** Status flow: Submitted -> Needs fix -> Approved or Rejected. An Approved submission can later be Revoked. Needs fix, Rejected and Revoked always carry a reason.
- **FR-11:** When the SFA opens a submission, the system suggests the points from the configured rule. The SFA confirms or adjusts them within the limits. An adjustment away from the rule requires a note.
- **FR-12:** Every decision is stored in an append-only history with who, what, when and why. Nothing in the history is edited or deleted.

### Point calculation
- **FR-13:** Approved points are calculated per head, per group and in total, applying the per-head maximum and the group cap for the student's category. The system stores the uncapped approved points as well as the capped (counted) points.
- **FR-14:** Rejected, Needs fix and Revoked submissions never contribute points.
- **FR-15:** The system flags rule conflicts for the SFA: participation plus winning for the same event, a lower level for an event already counted at a higher level, a per-head maximum already reached.

### Reports and exports
- **FR-16:** Student statement: approved activities, points per group, progress against thresholds.
- **FR-17:** Class report: for each student, counted points in each of the three groups, total, and complete or incomplete status.
- **FR-18:** Chase list: students below their threshold, so the SFA can follow up without searching.
- **FR-19:** Pending verification report.
- **FR-20:** Semester consolidation report, laid out to make entry on the KTU portal quick and accurate.
- **FR-21:** Export to Excel or CSV in version 1. PDF statements are planned for a later stage.

### Administration
- **FR-22:** Manage students, academic batches, departments, SFA assignments and the point rules (heads, levels, point values, caps, evidence requirements).
- **FR-23:** Import the approved skilling course list when KTU publishes it.

## 6. Evidence model

Evidence is a link to a file in the student's own Google Drive. This follows from two constraints: paid hosting and a dedicated institutional Google account are not available.

- The accepted sharing setting is "Anyone with the link, Viewer." This was decided as acceptable. Because the link is then effectively the secret, links are visible only to the student and the assigned SFA, are never written to logs, and are never shown on shared screens or reports.
- Students are told to share as Viewer only, never Editor.
- The system cannot stop a student from changing or deleting a file after approval. Protection comes from two things: the SFA's verification record in the database (the typed details plus the decision and time), and the physical Activity Points File required by the handbook, which stays the official evidence for auditors.
- A link that will not open is handled through the Needs fix status with a reason, not by manual chasing.
- No certificate files are stored in the system.

## 7. Non-functional requirements

### Security
- **NFR-1:** Row Level Security (RLS) on every table. Hiding a button is never treated as security.
- **NFR-2:** Approved points can be changed only through the SFA role, never directly by a student.
- **NFR-3:** Service-role credentials are never placed in frontend code.
- **NFR-4:** Links open in a new tab with safe settings. Any in-app preview is restricted to Google Drive.
- **NFR-5:** Collect only the student data that is needed. The category flag is treated as sensitive.

### Reliability and backup
- **NFR-6:** The system runs on free hosting, so no uptime guarantee is given. The paper file remains the official record during the pilot, so an outage delays work but never loses or blocks anything.
- **NFR-7:** A scheduled keep-alive job (every 3 days) prevents the database from pausing after a week of inactivity.
- **NFR-8:** A weekly export of the database to a second location. The free plan has no automatic backups.
- **NFR-9:** The SFA can export current data to Excel or CSV at any time.

### Performance and scale
- **NFR-10:** Design for about 200 students with 10 to 15 certificates each (around 3,000 records), and up to about 2,000 submissions a month if used across many classes. The pilot starts with one class of about 75.
- **NFR-11:** Lists of up to 200 students with search and filters respond in under 2 seconds on a normal connection.

### Usability
- **NFR-12:** A clean sidebar layout with dashboard cards, tables with search and filters, clear status labels and progress indicators. Responsive on phones.
- **NFR-13:** The SFA can clear a typical pending submission in a few clicks.

### Maintainability
- **NFR-14:** Point rules live in data tables. Changing a rule never needs a code change.
- **NFR-15:** Database changes are kept as versioned SQL scripts. The code is typed and documented so a successor can maintain it.

## 8. Technical decisions (summary)

- Frontend: Next.js, TypeScript, Tailwind CSS, shadcn/ui, hosted on Vercel.
- Backend: Supabase (PostgreSQL and Authentication) on the free tier, with no independent backend server.
- Files: none stored. Certificates are Google Drive links, as in section 6.
- Cost: free tier throughout the pilot. Supabase Pro is the upgrade path if funding becomes available, and no code change is needed.
- Free tier limits that matter: the database pauses after one week of inactivity, there are no automatic backups, and the database is capped at 500 MB, which is far above what about 3,000 small records need.

## 9. Assumptions and risks

- The SFA is willing to follow the Needs fix workflow instead of verifying by hand over messages.
- Students have a Google account and can set a sharing link.
- Risk: evidence stored by students can change after approval. Mitigated by the verification record and the paper file.
- Risk: free hosting can pause or fail. Mitigated by the keep-alive job, weekly export and the paper record.
- Risk: the developer is a student who will graduate. Mitigated by documentation and a handover plan (see open items).
- Risk: KTU may revise the rules. Mitigated by configurable rules.

## 10. Open items to confirm

Tracked in detail in [decisions.md](decisions.md). Items 1 to 12 are the original list; items 13 to 23 were added after review.

## 11. Next steps

- Review this draft with the SFA and settle the open items, starting with items 1 to 4 and 6.
- Stage 2: project setup (Next.js, Tailwind, Supabase connection, folder structure).
- Stage 3: database design and authentication. Each table will be discussed before it is created.
