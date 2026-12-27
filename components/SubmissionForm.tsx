"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { FormSection } from "./ui/FormSection";
import { submitActivity, updateSubmission, type SubmitResult } from "../app/student/submit/actions";

export type Activity = {
  id: string;
  code: string;
  name: string;
  point_rules: {
    rule_kind: "fixed" | "per_unit" | "level_based" | "tiered";
    point_rule_options: { id: string; option_label: string; display_order: number }[];
  } | null;
};

export type SubmissionInitialValues = {
  head: string;
  option?: string;
  units?: string;
  eventName: string;
  organizer: string;
  activityDate: string;
  certificateId?: string;
  description: string;
  driveLink: string;
};

const FIELD = "mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white px-3 py-2 text-base font-normal";

export function SubmissionForm({
  activities,
  submissionId,
  initialValues,
}: {
  activities: Activity[];
  submissionId?: string;
  initialValues?: SubmissionInitialValues;
}) {
  const router = useRouter();
  const [head, setHead] = useState(initialValues?.head ?? "");
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [pending, start] = useTransition();
  const rule = activities.find((a) => a.id === head)?.point_rules;
  const options = [...(rule?.point_rule_options ?? [])].sort((a, b) => a.display_order - b.display_order);

  // Submitting by hand keeps the typed values if the save fails.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    start(async () => {
      const res = submissionId
        ? await updateSubmission(submissionId, data)
        : await submitActivity(data);
      setResult(res);
      if (res.ok) {
        if (submissionId) {
          router.refresh();
        } else {
          form.reset();
          setHead("");
        }
      }
    });
  }

  const input = (name: keyof SubmissionInitialValues, label: string, type = "text", required = true) => (
    <label className="block text-sm font-medium">
      {label}
      <input name={name} type={type} required={required} defaultValue={initialValues?.[name] ?? ""} className={FIELD} />
    </label>
  );

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-5">
      <FormSection title="1. Activity">
      <label className="block text-sm font-medium sm:col-span-2">
        Activity
        <select name="head" required value={head} onChange={(e) => setHead(e.target.value)} className={FIELD}>
          <option value="">Select</option>
          {activities.map((a) => (
            <option key={a.id} value={a.id}>{a.code} {a.name}</option>
          ))}
        </select>
      </label>
      {options.length > 0 && (
        <label className="block text-sm font-medium">
          Level or category
          <select
            key={head}
            name="option"
            required
            defaultValue={head === initialValues?.head ? (initialValues?.option ?? "") : ""}
            className={FIELD}
          >
            <option value="">Select</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>{o.option_label}</option>
            ))}
          </select>
        </label>
      )}
      {rule?.rule_kind === "per_unit" && input("units", "Number of hours", "number")}
      </FormSection>
      <FormSection title="2. Event details">
      {input("eventName", "Event or activity name")}
      {input("organizer", "Organizer")}
      {input("activityDate", "Activity date", "date")}
      {input("certificateId", "Certificate ID (if it has one)", "text", false)}
      <label className="block text-sm font-medium sm:col-span-2">
        Short description
        <textarea name="description" required rows={3} defaultValue={initialValues?.description ?? ""} className={FIELD} />
      </label>
      </FormSection>
      <FormSection title="3. Certificate proof">
      <div className="sm:col-span-2">
      {input("driveLink", "Google Drive link to the certificate (share as Viewer only)", "url")}
      </div>
      </FormSection>
      {result && (
        <p role="status" className={`text-sm ${result.ok ? "text-green-800" : "text-red-700"}`}>{result.message}</p>
      )}
      <button disabled={pending} className="w-full rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60 md:w-auto">
        {pending
          ? (submissionId ? "Saving…" : "Submitting…")
          : (submissionId ? "Save and resubmit" : "Submit for verification")}
      </button>
    </form>
  );
}
