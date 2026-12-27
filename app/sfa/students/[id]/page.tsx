import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHeader } from "../../../../components/ui/PageHeader";
import { createClient } from "../../../../lib/supabase/server";

type Activity = {
  id: string;
  activity_name: string;
  organiser: string;
  activity_date: string;
  awarded_points: number | null;
  evidence_url: string;
  activity_heads: { code: string; name: string; activity_groups: { name: string } | null } | null;
};

async function Profile({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();
  // Row Level Security returns nothing for a student not assigned to this SFA.
  const [student, submissions, points, groups] = await Promise.all([
    supabase.from("students").select("student_identifier, category, profiles(full_name, email)").eq("id", id).maybeSingle(),
    supabase.from("submissions")
      .select("id, activity_name, organiser, activity_date, awarded_points, evidence_url, activity_heads(code, name, activity_groups(name))")
      .eq("student_id", id).eq("status", "approved").order("activity_date", { ascending: false }),
    supabase.from("student_group_points").select("activity_group_id, minimum_points, counted_points").eq("student_id", id),
    supabase.from("activity_groups").select("id, name").order("display_order"),
  ]);

  if (student.error || submissions.error || points.error || groups.error) {
    return <p role="alert">This profile could not be loaded. Please try again.</p>;
  }
  if (!student.data) return <p role="alert">Student not found among your assigned students.</p>;

  const person = student.data.profiles as unknown as { full_name: string; email: string } | null;
  const activities = (submissions.data ?? []) as unknown as Activity[];

  return (
    <>
      <PageHeader
        title={person?.full_name ?? student.data.student_identifier}
        subtitle={`Register number: ${student.data.student_identifier} · ${student.data.category} · ${person?.email ?? ""}`}
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {groups.data.map((g) => {
          const p = points.data.find((x) => x.activity_group_id === g.id);
          return (
            <div key={g.id} className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-sm text-slate-600">{g.name}</p>
              <p className="text-xl font-semibold">{p?.counted_points ?? "Unavailable"}</p>
              <p className="text-xs text-slate-500">Minimum {p?.minimum_points ?? "not set"}</p>
            </div>
          );
        })}
      </div>
      {activities.length === 0 ? (
        <p className="text-sm text-slate-600">No approved activities yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="stack w-full text-left text-sm">
            <thead className="bg-slate-50">
              <tr>{["Activity", "Date", "Category", "Activity head", "Points awarded", "Certificate"].map((h) => <th key={h} className="p-3">{h}</th>)}</tr>
            </thead>
            <tbody>
              {activities.map((a) => (
                <tr key={a.id} className="border-t border-slate-200 align-top">
                  <td data-label="Activity" className="p-3"><span>{a.activity_name}<br /><span className="text-slate-500">{a.organiser}</span></span></td>
                  <td data-label="Date" className="p-3 whitespace-nowrap">{a.activity_date}</td>
                  <td data-label="Category" className="p-3">{a.activity_heads?.activity_groups?.name}</td>
                  <td data-label="Activity head" className="p-3">{a.activity_heads?.code} {a.activity_heads?.name}</td>
                  <td data-label="Points awarded" className="p-3">{a.awarded_points ?? "-"}</td>
                  <td data-label="Certificate" className="p-3"><a href={a.evidence_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">Open</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-slate-500">Category totals apply the activity point caps, so they can be lower than the sum of awarded points.</p>
    </>
  );
}

export default function SfaStudentProfilePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <p className="mb-3 text-sm"><Link href="/sfa/students" className="text-blue-600">← All students</Link></p>
      <Suspense fallback={<p className="text-sm text-slate-600">Loading profile…</p>}>
        <Profile params={params} />
      </Suspense>
    </>
  );
}
