import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { SubmissionForm, type Activity } from "../../../../../components/SubmissionForm";
import { PageHeader } from "../../../../../components/ui/PageHeader";
import { isUuid } from "../../../../../lib/action-validation";
import { createClient } from "../../../../../lib/supabase/server";

async function EditSubmissionLoader({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!isUuid(id)) {
    return <p role="alert">Invalid submission link.</p>;
  }

  const supabase = await createClient();
  // Row Level Security ensures students can load only their own submission.
  const [subRes, activitiesRes] = await Promise.all([
    supabase
      .from("submissions")
      .select("id, activity_head_id, point_rule_option_id, units, activity_name, organiser, activity_date, certificate_id, description, evidence_url, status, status_reason")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("activity_heads")
      .select("id, code, name, point_rules(rule_kind, point_rule_options(id, option_label, display_order))")
      .eq("is_active", true),
  ]);

  if (subRes.error || activitiesRes.error) {
    return <p role="alert">This submission could not be loaded. Please try again.</p>;
  }
  const sub = subRes.data;
  if (!sub) {
    return <p role="alert">Submission not found.</p>;
  }
  if (sub.status !== "submitted" && sub.status !== "needs_fix") {
    return <p role="alert">Only submitted or needs-fix submissions can be edited.</p>;
  }

  const activities = ((activitiesRes.data ?? []) as unknown as Activity[]).sort((a, b) =>
    a.code.localeCompare(b.code, undefined, { numeric: true }),
  );

  return (
    <div className="space-y-4">
      {sub.status_reason ? (
        <p className="max-w-2xl rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          SFA feedback: {sub.status_reason}
        </p>
      ) : null}
      <SubmissionForm
        activities={activities}
        submissionId={sub.id}
        initialValues={{
          head: sub.activity_head_id,
          option: sub.point_rule_option_id ?? "",
          units: sub.units === null ? "" : String(sub.units),
          eventName: sub.activity_name,
          organizer: sub.organiser,
          activityDate: sub.activity_date,
          certificateId: sub.certificate_id ?? "",
          description: sub.description,
          driveLink: sub.evidence_url,
        }}
      />
    </div>
  );
}

export default function EditSubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <PageHeader
        title="Edit submission"
        subtitle="Update your details or Google Drive link. Saving a needs-fix submission sends it back for verification."
        action={
          <Link href="/student/submissions" className="text-sm text-blue-700 underline">
            Back to My submissions
          </Link>
        }
      />
      <Suspense fallback={<p className="text-sm text-slate-600">Loading submission…</p>}>
        <EditSubmissionLoader params={params} />
      </Suspense>
    </>
  );
}
