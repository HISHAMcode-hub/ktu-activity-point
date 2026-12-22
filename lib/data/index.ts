// The data layer the screens call. Right now it returns mock data.
// Dev A fixes the final signatures; swapping to real data should only touch
// this folder. Server components call these functions.
import type { StudentProgress, Submission } from "../../types/domain";
import { DEMO_STUDENT_ID, mockProgress, students, submissions } from "./mock";

export { DEMO_STUDENT_ID };

export async function listStudentSubmissions(studentId: string): Promise<Submission[]> {
  return submissions.filter((s) => s.studentId === studentId);
}

export async function listPendingSubmissions(): Promise<Submission[]> {
  return submissions.filter((s) => s.status === "submitted");
}

export async function getStudentProgress(studentId: string): Promise<StudentProgress> {
  return mockProgress(studentId);
}

export async function getClassReport(): Promise<StudentProgress[]> {
  return students.map((s) => mockProgress(s.id));
}

// Still to be agreed with Dev A (not used by any screen yet):
//   submitActivity(input)            -> { ok: true, id } | { ok: false, code }
//   decideSubmission({ id, decision, points?, reason? })
//   revokeSubmission({ id, reason })
// Screens should call these through server actions once they exist.
