import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHeader } from "../../../components/ui/PageHeader";
import { getProgress } from "../../../lib/report";

async function StudentList() {
  await connection();
  // Row Level Security limits results to students assigned to this SFA.
  const students = await getProgress();
  if (students.length === 0) return <p className="text-sm text-slate-600">No students are assigned to you yet.</p>;

  return (
    <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
      {students.map((s) => (
        <li key={s.id}>
          <Link href={`/sfa/students/${s.id}`} className="flex flex-wrap justify-between gap-2 p-4 hover:bg-slate-50">
            <span><strong>{s.name}</strong> <span className="text-slate-600">{s.identifier}</span></span>
            <span className="text-sm text-slate-600">{s.category} · {s.total ?? "Total unavailable"}{s.total !== null && " points"}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function SfaStudentsPage() {
  return (
    <>
      <PageHeader title="Students" subtitle="Open a student to see their profile and approved activities." />
      <Suspense fallback={<p className="text-sm text-slate-600">Loading students…</p>}>
        <StudentList />
      </Suspense>
    </>
  );
}
