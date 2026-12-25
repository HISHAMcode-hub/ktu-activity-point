import { Suspense } from "react";
import { connection } from "next/server";
import { PendingQueue, type Pending } from "../../components/PendingQueue";
import { PageHeader } from "../../components/ui/PageHeader";
import { createClient } from "../../lib/supabase/server";

async function QueueContent() {
  await connection();
  const supabase = await createClient();
  // Row Level Security returns only students assigned to this SFA.
  const { data, error } = await supabase
    .from("submissions")
    .select(
      "id, student_id, activity_head_id, activity_name, organiser, activity_date, certificate_id, description, evidence_url, units, activity_date_outside_study_period, students(student_identifier, profiles(full_name)), activity_heads(code, name, is_active, max_points_per_student, point_rules(fixed_points, points_per_unit, max_units_per_student)), point_rule_options(option_label, points)",
    )
    .eq("status", "submitted")
    .order("created_at");

  const pendingItems = (data ?? []) as unknown as Pending[];
  const { data: approvedRows, error: approvedError } = pendingItems.length
    ? await supabase.from("submissions")
        .select("student_id, activity_head_id, units, awarded_points")
        .eq("status", "approved")
    : { data: [], error: null };
  const prior = new Map<string, { units: number; points: number }>();
  for (const row of approvedRows ?? []) {
    const key = `${row.student_id}:${row.activity_head_id}`;
    const totals = prior.get(key) ?? { units: 0, points: 0 };
    totals.units += Number(row.units ?? 0);
    totals.points += Number(row.awarded_points ?? 0);
    prior.set(key, totals);
  }
  const items = pendingItems.map((item) => ({
    ...item,
    previousApprovedUnits: prior.get(`${item.student_id}:${item.activity_head_id}`)?.units ?? 0,
    previousAwardedPoints: prior.get(`${item.student_id}:${item.activity_head_id}`)?.points ?? 0,
  }));

  if (error || approvedError) return <p role="alert">The queue could not be loaded. Please try again.</p>;
  return <PendingQueue items={items} />;
}

export default function SfaQueue() {
  return (
    <>
      <PageHeader title="Pending verification" subtitle="Open each certificate, check it against the details, then decide." />
      <Suspense fallback={<p className="text-sm text-slate-600">Loading queue…</p>}>
        <QueueContent />
      </Suspense>
    </>
  );
}
