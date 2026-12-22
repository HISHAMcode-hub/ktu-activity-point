// Fake data for development. Never put real student data here.
import type { StudentCategory, StudentProgress, Submission } from "../../types/domain";

export const DEMO_STUDENT_ID = "s1";

export const students: { id: string; name: string; category: StudentCategory }[] = [
  { id: "s1", name: "Anjali Menon", category: "regular" },
  { id: "s2", name: "Rahul Nair", category: "lateral_entry" },
  { id: "s3", name: "Fathima Noor", category: "pwd" },
  { id: "s4", name: "Arjun Das", category: "regular" },
  { id: "s5", name: "Meera Krishnan", category: "regular" },
];

const link = (n: number) =>
  `https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz01234${n}/view`;

export const submissions: Submission[] = [
  { id: "x1", studentId: "s1", studentName: "Anjali Menon", group: 1, head: "Sample technical event", level: "State", eventName: "State hackathon", organizer: "IEEE", activityDate: "2026-02-14", certificateId: "H-2201", description: "Second place.", driveLink: link(1), status: "approved", points: 25 },
  { id: "x2", studentId: "s1", studentName: "Anjali Menon", group: 2, head: "Sample sports activity", level: "College", eventName: "Inter-department football", organizer: "College union", activityDate: "2026-03-02", description: "Team member.", driveLink: link(2), status: "approved", points: 15 },
  { id: "x3", studentId: "s1", studentName: "Anjali Menon", group: 3, head: "Sample volunteering", level: "College", eventName: "Blood donation camp", organizer: "NSS", activityDate: "2026-04-10", description: "Volunteer.", driveLink: link(3), status: "needs_fix", points: null, reason: "The certificate link did not open. Share it as Anyone with the link, Viewer." },
  { id: "x4", studentId: "s1", studentName: "Anjali Menon", group: 1, head: "Sample technical event", level: "National", eventName: "Robotics workshop", organizer: "IIT", activityDate: "2026-05-21", certificateId: "R-889", description: "Participation.", driveLink: link(4), status: "submitted", points: null },
  { id: "x5", studentId: "s2", studentName: "Rahul Nair", group: 2, head: "Sample sports activity", level: "Zonal", eventName: "Zonal cricket", organizer: "KTU", activityDate: "2026-01-19", description: "Played in the zonal team.", driveLink: link(5), status: "submitted", points: null },
  { id: "x6", studentId: "s3", studentName: "Fathima Noor", group: 3, head: "Sample volunteering", level: "College", eventName: "Literacy drive", organizer: "NSS", activityDate: "2026-03-30", description: "Weekly volunteering.", driveLink: link(6), status: "approved", points: 20 },
  { id: "x7", studentId: "s4", studentName: "Arjun Das", group: 1, head: "Sample technical event", level: "College", eventName: "Coding contest", organizer: "CSE association", activityDate: "2026-02-03", certificateId: "C-31", description: "Winner.", driveLink: link(7), status: "submitted", points: null },
  { id: "x8", studentId: "s5", studentName: "Meera Krishnan", group: 1, head: "Sample technical event", level: "State", eventName: "Paper presentation", organizer: "NIT", activityDate: "2026-04-18", description: "Presented a paper.", driveLink: link(8), status: "rejected", points: null, reason: "Certificate is dated before you joined the programme." },
];

const REQUIRED: Record<StudentCategory, { perGroup: number; total: number }> = {
  regular: { perGroup: 40, total: 120 },
  lateral_entry: { perGroup: 30, total: 90 },
  pwd: { perGroup: 20, total: 60 },
};

// MOCK ONLY. The real calculation (per-head maximum, then group cap) lives in
// the database (Dev A, FR-13). Do not copy this into the real data layer.
export function mockProgress(studentId: string): StudentProgress {
  const student = students.find((s) => s.id === studentId) ?? students[0];
  const need = REQUIRED[student.category];
  const groups = ([1, 2, 3] as const).map((group) => {
    const sum = submissions
      .filter((s) => s.studentId === student.id && s.group === group && s.status === "approved")
      .reduce((acc, s) => acc + (s.points ?? 0), 0);
    return { group, counted: Math.min(sum, need.perGroup), required: need.perGroup };
  });
  return {
    studentId: student.id,
    studentName: student.name,
    category: student.category,
    groups,
    total: groups.reduce((a, g) => a + g.counted, 0),
    requiredTotal: need.total,
    complete: groups.every((g) => g.counted >= g.required),
  };
}
