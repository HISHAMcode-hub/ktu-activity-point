import type { SubmissionStatus } from "../../types/domain";

const STYLES: Record<SubmissionStatus, { label: string; classes: string }> = {
  submitted: { label: "Submitted", classes: "bg-blue-50 text-blue-800 ring-blue-200" },
  needs_fix: { label: "Needs fix", classes: "bg-amber-50 text-amber-800 ring-amber-200" },
  approved: { label: "Approved", classes: "bg-green-50 text-green-800 ring-green-200" },
  rejected: { label: "Rejected", classes: "bg-red-50 text-red-800 ring-red-200" },
  revoked: { label: "Revoked", classes: "bg-orange-50 text-orange-800 ring-orange-200" },
  withdrawn: { label: "Withdrawn", classes: "bg-slate-100 text-slate-700 ring-slate-200" },
};

export function StatusBadge({ status }: { status: SubmissionStatus }) {
  const s = STYLES[status];
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${s.classes}`}>
      {s.label}
    </span>
  );
}
