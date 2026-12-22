import { toCsv } from "../../../../lib/csv";
import { getProfile } from "../../../../lib/auth";
import { getClassReport } from "../../../../lib/data";

export async function GET() {
  if ((await getProfile())?.role !== "sfa") return new Response("Not allowed", { status: 403 });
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
