import { connection } from "next/server";
import { SubmissionForm, type Activity } from "../../../components/SubmissionForm";
import { PageHeader } from "../../../components/ui/PageHeader";
import { createClient } from "../../../lib/supabase/server";

export default async function NewSubmission() {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activity_heads")
    .select("id, code, name, point_rules(rule_kind, point_rule_options(id, option_label, display_order))")
    .eq("is_active", true);
  const activities = ((data ?? []) as unknown as Activity[]).sort((a, b) =>
    a.code.localeCompare(b.code, undefined, { numeric: true }),
  );

  return (
    <>
      <PageHeader title="New submission" subtitle="Add one activity and the Drive link to its certificate." />
      {error || activities.length === 0 ? (
        <p role="alert">The activity list could not be loaded. Ask your administrator to check the database setup.</p>
      ) : (
        <SubmissionForm activities={activities} />
      )}
    </>
  );
}
