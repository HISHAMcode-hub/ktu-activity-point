import { EmptyState } from "../../../components/ui/EmptyState";
import { PageHeader } from "../../../components/ui/PageHeader";
import { getClassReport } from "../../../lib/data";

const CATEGORY: Record<string, string> = { regular: "Regular", lateral_entry: "Lateral entry", pwd: "PwD" };

export default async function ReportsPage() {
  const rows = await getClassReport();
  const chase = rows.filter((r) => !r.complete);

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Counted points per group and the students who still need to catch up."
        action={
          <a href="/api/export/class-report" className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50">
            Download class report (CSV)
          </a>
        }
      />

      <h2 className="mb-2 font-semibold">Class report</h2>
      <div className="mb-8 overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-2 font-medium">Student</th>
              <th className="px-4 py-2 font-medium">Category</th>
              <th className="px-4 py-2 font-medium">Group 1</th>
              <th className="px-4 py-2 font-medium">Group 2</th>
              <th className="px-4 py-2 font-medium">Group 3</th>
              <th className="px-4 py-2 font-medium">Total</th>
              <th className="px-4 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.studentId}>
                <td className="px-4 py-2 font-medium">{r.studentName}</td>
                <td className="px-4 py-2">{CATEGORY[r.category]}</td>
                {r.groups.map((g) => (
                  <td key={g.group} className="px-4 py-2">
                    {g.counted} / {g.required}
                  </td>
                ))}
                <td className="px-4 py-2">
                  {r.total} / {r.requiredTotal}
                </td>
                <td className="px-4 py-2">{r.complete ? "Complete" : "Incomplete"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mb-2 font-semibold">Chase list</h2>
      {chase.length === 0 ? (
        <EmptyState message="Every student has reached the minimum in all groups." />
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white text-sm">
          {chase.map((r) => (
            <li key={r.studentId} className="px-4 py-3">
              <p className="font-medium">{r.studentName}</p>
              <p className="text-slate-600">
                {r.groups
                  .filter((g) => g.counted < g.required)
                  .map((g) => `Group ${g.group}: ${g.required - g.counted} more`)
                  .join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
