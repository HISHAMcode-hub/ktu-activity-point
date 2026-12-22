import { toCsv } from "../../../../lib/csv";
import { getClassReport } from "../../../../lib/data";

// TODO(Dev A): once real data is used, check the signed-in user is an SFA
// before returning anything. Never use the service-role key here.
export async function GET() {
  const rows = await getClassReport();
  const csv = toCsv([
    ["Student", "Category", "Group 1", "Group 2", "Group 3", "Total", "Status"],
    ...rows.map((r) => [
      r.studentName,
      r.category,
      ...r.groups.map((g) => g.counted),
      r.total,
      r.complete ? "Complete" : "Incomplete",
    ]),
  ]);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="class-report.csv"',
    },
  });
}
