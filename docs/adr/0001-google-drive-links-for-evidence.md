# ADR 0001: Store certificate evidence as Google Drive links

Status: Accepted · Date: 2026-12-13

## Context
Paid hosting and a dedicated institutional Google account are not available. Storing certificate files would use limited free storage and add upload, scanning and retention work. The handbook already requires a physical Activity Points File as official evidence.

## Decision
Students submit a link to a file in their own Google Drive, shared as "Anyone with the link, Viewer". The system accepts only Google Drive links, extracts the file ID, rebuilds a clean link, and never fetches the URL. No files are stored.

## Consequences
- Zero storage cost and no file-handling code.
- A student can change or delete a file after approval. Mitigated by the SFA's verification record in the database and the paper file.
- The link is effectively the secret: visible only to the student and assigned SFA, never logged, never shown in shared reports.
- Broken links are handled with the Needs fix status.
- Not suitable for a company deployment (files disappear when someone leaves). Move to private storage with signed URLs there.
