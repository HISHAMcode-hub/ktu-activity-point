import { Suspense } from "react";
import { connection } from "next/server";
import { SubmissionForm, type Activity } from "../../../components/SubmissionForm";
import { PageHeader } from "../../../components/ui/PageHeader";
import { createClient } from "../../../lib/supabase/server";

async function SubmissionLoader() {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activity_heads")
    .select("id, code, name, point_rules(rule_kind, point_rule_options(id, option_label, display_order))")
    .eq("is_active", true);
  const activities = ((data ?? []) as unknown as Activity[]).sort((a, b) =>
    a.code.localeCompare(b.code, undefined, { numeric: true }),
  );

  if (error || activities.length === 0) {
    return <p role="alert">The activity list could not be loaded. Ask your administrator to check the database setup.</p>;
  }
  return <SubmissionForm activities={activities} />;
}

export default function NewSubmission() {
  return (
    <>
      <PageHeader title="New submission" subtitle="Add one activity and the Drive link to its certificate." />
      <Suspense fallback={<p className="text-sm text-slate-600">Loading form…</p>}>
        <SubmissionLoader />
      </Suspense>
    </>
  );
}
