// TEMPORARY hand-written types so the screens can be built.
// When Dev A commits the generated database types, replace the imports of this
// file with the generated ones and delete anything that is no longer needed.

export type Role = "student" | "sfa" | "admin";

export type StudentCategory = "regular" | "lateral_entry" | "pwd";

export type SubmissionStatus =
  | "submitted"
  | "needs_fix"
  | "approved"
  | "rejected"
  | "revoked"
  | "withdrawn";

export type ActivityGroup = 1 | 2 | 3;

export interface Submission {
  id: string;
  studentId: string;
  studentName: string;
  group: ActivityGroup;
  head: string;
  level: string;
  eventName: string;
  organizer: string;
  activityDate: string; // ISO date, YYYY-MM-DD
  certificateId?: string;
  description: string;
  driveLink: string;
  status: SubmissionStatus;
  points: number | null;
  reason?: string;
}

export interface GroupProgress {
  group: ActivityGroup;
  counted: number;
  required: number;
}

export interface StudentProgress {
  studentId: string;
  studentName: string;
  category: StudentCategory;
  groups: GroupProgress[];
  total: number;
  requiredTotal: number;
  complete: boolean;
}
