import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHeader } from "../../components/ui/PageHeader";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { getProgress } from "../../lib/report";

async function StudentOverview() {
  await connection();
  const [me] = await getProgress();

  if (!me) return <p role="alert">Your student record is not set up yet. Ask your administrator.</p>;

  return (
    <>
      <PageHeader
        title={`Welcome, ${me.name}`}
        subtitle="Your approved points against the minimum in each group."
        action={
          <Link href="/student/submit" className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
            New submission
          </Link>
        }
      />
      <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
        {me.groups.map((g, i) => g.counted === null ? (
          <p key={i} className="text-sm text-amber-800">Group {i + 1}: score calculation is pending confirmation of the applicable KTU cap.</p>
        ) : (
          <ProgressBar key={i} label={`Group ${i + 1}`} value={g.counted} max={g.required} />
        ))}
        {me.total === null ? (
          <p className="text-sm text-amber-800">Total: unavailable until all group caps are confirmed.</p>
        ) : (
          <ProgressBar label="Total" value={me.total} max={me.requiredTotal} />
        )}
        <p className="text-sm text-slate-600">
          {me.complete ? "You have reached the minimum in every group." : "You need the minimum in all three groups."}
        </p>
        <Link href="/student/submissions" className="inline-block text-sm text-blue-700 underline">
          See my submissions
        </Link>
      </section>
    </>
  );
}

export default function StudentDashboard() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-600">Loading dashboard…</p>}>
      <StudentOverview />
    </Suspense>
  );
}
