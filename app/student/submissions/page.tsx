import { EmptyState } from "../../../components/ui/EmptyState";
import { PageHeader } from "../../../components/ui/PageHeader";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import { DEMO_STUDENT_ID, listStudentSubmissions } from "../../../lib/data";

export default async function MySubmissions() {
  const items = await listStudentSubmissions(DEMO_STUDENT_ID);
  return (
    <>
      <PageHeader title="My submissions" subtitle="Status of every activity you have submitted." />
      {items.length === 0 ? (
        <EmptyState message="You have not submitted anything yet." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-2 font-medium">Activity</th>
                <th className="px-4 py-2 font-medium">Group</th>
                <th className="px-4 py-2 font-medium">Date</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((s) => (
                <tr key={s.id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium">{s.eventName}</p>
                    <p className="text-slate-500">{s.organizer}</p>
                    {s.reason ? <p className="mt-1 text-amber-800">Reason: {s.reason}</p> : null}
                  </td>
                  <td className="px-4 py-3">{s.group}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{s.activityDate}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="px-4 py-3">{s.points ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
