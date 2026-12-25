import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Skeleton } from "../../components/ui/Skeleton";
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
      <section className="mb-4 flex flex-wrap items-center gap-6 rounded-lg bg-slate-900 p-6 text-white">
        {me.total === null ? (
          <p>Total is unavailable until all group caps are confirmed.</p>
        ) : (
          <>
            <svg viewBox="0 0 36 36" className="size-36" role="img" aria-label={`${me.total} of ${me.requiredTotal} total points`}>
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="#ffffff22" strokeWidth="3.2" />
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="#ffc247" strokeWidth="3.2" pathLength="100" strokeLinecap="round" transform="rotate(-90 18 18)"
                strokeDasharray={`${me.requiredTotal > 0 ? Math.min(100, (me.total / me.requiredTotal) * 100) : 0} 100`} />
              <text x="18" y="21" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="700">{me.total}</text>
            </svg>
            <div>
              <p className="text-2xl font-semibold">{me.total} of {me.requiredTotal} points</p>
              <p className="text-indigo-200">Approved total so far</p>
            </div>
          </>
        )}
      </section>
      <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
        {me.groups.map((g, i) => g.counted === null ? (
          <p key={i} className="text-sm text-amber-800">Group {i + 1}: score calculation is pending confirmation of the applicable KTU cap.</p>
        ) : (
          <ProgressBar key={i} label={`Group ${i + 1}`} value={g.counted} max={g.required} />
        ))}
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
    <Suspense fallback={<Skeleton />}>
      <StudentOverview />
    </Suspense>
  );
}
