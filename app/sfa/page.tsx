import { connection } from "next/server";
import { PendingQueue, type Pending } from "../../components/PendingQueue";
import { PageHeader } from "../../components/ui/PageHeader";
import { createClient } from "../../lib/supabase/server";

export default async function SfaQueue() {
  await connection();
  const supabase = await createClient();
  // Row Level Security returns only students assigned to this SFA.
  const { data, error } = await supabase
    .from("submissions")
    .select(
      "id, activity_name, organiser, activity_date, certificate_id, description, evidence_url, units, activity_date_outside_study_period, students(student_identifier, profiles(full_name)), activity_heads(code, name, max_points_per_student, point_rules(fixed_points, points_per_unit)), point_rule_options(option_label, points)",
    )
    .eq("status", "submitted")
    .order("created_at");

  return (
    <>
      <PageHeader title="Pending verification" subtitle="Open each certificate, check it against the details, then decide." />
      {error ? (
        <p role="alert">The queue could not be loaded. Please try again.</p>
      ) : (
        <PendingQueue items={(data ?? []) as unknown as Pending[]} />
      )}
    </>
  );
}
