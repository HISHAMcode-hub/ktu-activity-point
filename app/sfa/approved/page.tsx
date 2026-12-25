import { Suspense } from "react";
import { connection } from "next/server";
import { ApprovedList, type ApprovedItem } from "../../../components/ApprovedList";
import { PageHeader } from "../../../components/ui/PageHeader";
import { createClient } from "../../../lib/supabase/server";

async function ApprovedContent() {
  await connection();
  const supabase = await createClient();
  // Row Level Security limits results to students assigned to this SFA.
  const { data, error } = await supabase
    .from("submissions")
    .select(
      "id, activity_name, organiser, activity_date, awarded_points, evidence_url, students(student_identifier, profiles(full_name)), activity_heads(code, name)",
    )
    .eq("status", "approved")
    .order("updated_at", { ascending: false });

  if (error) return <p role="alert">Approved submissions could not be loaded. Please try again.</p>;
  return <ApprovedList items={(data ?? []) as unknown as ApprovedItem[]} />;
}

export default function ApprovedSubmissionsPage() {
  return (
    <>
      <PageHeader
        title="Approved submissions"
        subtitle="Previously approved activities for your assigned students. Revoking requires a reason and is recorded in decision history."
      />
      <Suspense fallback={<p className="text-sm text-slate-600">Loading approved submissions…</p>}>
        <ApprovedContent />
      </Suspense>
    </>
  );
}
