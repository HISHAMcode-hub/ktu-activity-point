import Link from "next/link";
import { PageHeader } from "../../components/ui/PageHeader";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { DEMO_STUDENT_ID, getStudentProgress, listStudentSubmissions } from "../../lib/data";

export default async function StudentDashboard() {
  const progress = await getStudentProgress(DEMO_STUDENT_ID);
  const recent = (await listStudentSubmissions(DEMO_STUDENT_ID)).slice(0, 4);

  return (
    <>
      <PageHeader
        title={`Welcome, ${progress.studentName}`}
        subtitle="Your approved points against the minimum in each group."
        action={
          <Link href="/student/submit" className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
            New submission
          </Link>
        }
      />
      <section className="mb-6 rounded-lg border border-slate-200 bg-white p-5">
        {/* Decision 13 (pending): whether students may see their own category. */}
        <div className="space-y-4">
          {progress.groups.map((g) => (
            <ProgressBar key={g.group} label={`Group ${g.group}`} value={g.counted} max={g.required} />
          ))}
          <ProgressBar label="Total" value={progress.total} max={progress.requiredTotal} />
        </div>
        <p className="mt-4 text-sm text-slate-600">
          {progress.complete ? "You have reached the minimum in every group." : "Keep going. You need the minimum in all three groups."}
        </p>
      </section>
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-semibold">Recent submissions</h2>
        <ul className="divide-y divide-slate-100">
          {recent.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span>{s.eventName}</span>
              <StatusBadge status={s.status} />
            </li>
          ))}
        </ul>
        <Link href="/student/submissions" className="mt-3 inline-block text-sm text-blue-700 underline">
          See all submissions
        </Link>
      </section>
    </>
  );
}
