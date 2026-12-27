import { Suspense } from "react";
import { connection } from "next/server";
import { PrintButton } from "../../../components/PrintButton";
import { EmptyState } from "../../../components/ui/EmptyState";
import { PageHeader } from "../../../components/ui/PageHeader";
import { Skeleton } from "../../../components/ui/Skeleton";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import { getMyStatement } from "../../../lib/report";
import type { SubmissionStatus } from "../../../types/domain";

async function StatementContent() {
  await connection();
  const statement = await getMyStatement();

  if (!statement) {
    return <p role="alert">Your student record is not set up yet. Ask your administrator.</p>;
  }

  const { progress, activities } = statement;

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-900">{progress.name}</h2>
        <p className="text-sm text-slate-600">
          Register number: <span className="font-mono">{progress.identifier}</span> · Category: {progress.category}
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          {progress.groups.map((g, i) => (
            <div key={i} className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Group {i + 1}</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {g.counted === null ? "Pending cap" : `${g.counted} / ${g.required}`}
              </p>
            </div>
          ))}
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Total</p>
            <p className="mt-1 text-lg font-semibold text-slate-900">
              {progress.total === null ? "Pending cap" : `${progress.total} / ${progress.requiredTotal}`}
            </p>
          </div>
        </div>
        <p className="mt-3 text-sm text-slate-700">
          Status: {progress.complete ? "Complete (all three group minimums met)" : "Incomplete"}
        </p>
      </section>

      <section aria-labelledby="ledger-heading" className="space-y-3">
        <div>
          <h2 id="ledger-heading" className="text-lg font-semibold">Activity ledger</h2>
          <p className="text-xs text-slate-500">
            Displays awarded points per activity. Group totals above reflect configured head, shared-bucket, and group caps.
          </p>
        </div>
        {activities.length === 0 ? (
          <EmptyState message="No submissions recorded yet." />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="stack w-full md:min-w-[640px] divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-600">
                <tr>
                  <th scope="col" className="px-4 py-3">Date</th>
                  <th scope="col" className="px-4 py-3">Head</th>
                  <th scope="col" className="px-4 py-3">Activity</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3 text-right">Awarded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activities.map((a) => (
                  <tr key={a.id}>
                    <td data-label="Date" className="whitespace-nowrap px-4 py-3 text-slate-700">{a.activityDate}</td>
                    <td data-label="Head" className="px-4 py-3 text-slate-700">
                      <span className="font-mono text-xs">{a.activityCode}</span> {a.activityHead}
                    </td>
                    <td data-label="Activity" className="px-4 py-3 font-medium text-slate-900">{a.activityName}</td>
                    <td data-label="Status" className="px-4 py-3">
                      <StatusBadge status={a.status as SubmissionStatus} />
                    </td>
                    <td data-label="Awarded" className="px-4 py-3 text-right text-slate-900">
                      {a.awardedPoints === null ? "—" : a.awardedPoints}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function StudentStatementPage() {
  return (
    <>
      <PageHeader
        title="Activity statement"
        subtitle="Your group totals and complete submission ledger. The physical Activity Points File remains the official record."
        action={<PrintButton />}
      />
      <Suspense fallback={<Skeleton />}>
        <StatementContent />
      </Suspense>
    </>
  );
}
