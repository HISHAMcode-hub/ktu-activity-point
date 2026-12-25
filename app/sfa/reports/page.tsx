import { Suspense } from "react";
import { connection } from "next/server";
import { EmptyState } from "../../../components/ui/EmptyState";
import { PageHeader } from "../../../components/ui/PageHeader";
import { getProgress, selectChaseRows } from "../../../lib/report";

async function ReportsList() {
  await connection();
  const rows = await getProgress();
  const chaseRows = selectChaseRows(rows);

  if (rows.length === 0) return <EmptyState message="No students are assigned to you yet." />;

  return (
    <div className="space-y-6">
      <section aria-labelledby="chase-heading">
        <h2 id="chase-heading" className="mb-2 text-lg font-semibold">
          Chase list ({chaseRows.length})
        </h2>
        <p className="mb-3 text-sm text-slate-600">
          Students below a confirmed group minimum. Groups with unconfirmed caps are not flagged as deficits.
        </p>
        {chaseRows.length === 0 ? (
          <EmptyState message="No students are currently below a confirmed group minimum." />
        ) : (
          <ul className="divide-y divide-amber-100 rounded-lg border border-amber-200 bg-amber-50/50 text-sm">
            {chaseRows.map((r) => (
              <li key={r.id} className="px-4 py-3">
                <p className="font-medium text-slate-900">{r.name} ({r.identifier}), {r.category}</p>
                <p className="text-amber-900">
                  {r.groups
                    .map((g, i) => `Group ${i + 1}: ${g.counted === null ? "pending cap confirmation" : `${g.counted}/${g.required}`}`)
                    .join(", ")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="class-report-heading">
        <h2 id="class-report-heading" className="mb-3 text-lg font-semibold">
          Class report ({rows.length})
        </h2>
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white text-sm">
          {rows.map((r) => (
            <li key={r.id} className="px-4 py-3">
              <p className="font-medium">{r.name} ({r.identifier}), {r.category}</p>
              <p>Total {r.total === null ? "pending KTU cap confirmation" : `${r.total} of ${r.requiredTotal}`}. {r.complete ? "Complete" : "Incomplete"}</p>
              <p className="text-slate-600">
                {r.groups.map((g, i) => `Group ${i + 1}: ${g.counted === null ? "pending cap confirmation" : `${g.counted}/${g.required}`}`).join(", ")}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function ReportsPage() {
  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Counted points per group and what each student still needs."
        action={
          <a href="/api/export/class-report" className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50">
            Download class report (CSV)
          </a>
        }
      />
      <Suspense fallback={<p className="text-sm text-slate-600">Loading reports…</p>}>
        <ReportsList />
      </Suspense>
    </>
  );
}
