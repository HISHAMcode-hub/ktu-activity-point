"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { assignStudentSfa } from "../app/admin/actions";

export type SfaOption = {
  id: string;
  fullName: string;
  email: string;
};

export function AdminSfaAssignmentControl({
  studentId,
  studentName,
  currentActiveSfaId,
  sfas,
}: {
  studentId: string;
  studentName: string;
  currentActiveSfaId: string | null;
  sfas: SfaOption[];
}) {
  const router = useRouter();
  const [selectedSfaId, setSelectedSfaId] = useState(currentActiveSfaId ?? "");
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();

  const unchanged = !selectedSfaId || selectedSfaId === currentActiveSfaId;

  function onAssign() {
    if (!selectedSfaId) {
      setFeedback({ ok: false, message: "Select an active SFA." });
      return;
    }
    setFeedback(null);
    start(async () => {
      const res = await assignStudentSfa(studentId, selectedSfaId);
      setFeedback(res);
      if (res.ok) router.refresh();
    });
  }

  if (sfas.length === 0) {
    return <span className="text-xs text-slate-500">No active SFAs</span>;
  }

  return (
    <div className="min-w-52 space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={`Select SFA for ${studentName}`}
          value={selectedSfaId}
          disabled={pending}
          onChange={(e) => {
            setSelectedSfaId(e.target.value);
            setFeedback(null);
          }}
          className="min-w-36 flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 disabled:opacity-60"
        >
          <option value="">Select SFA…</option>
          {sfas.map((sfa) => (
            <option key={sfa.id} value={sfa.id}>
              {sfa.fullName}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={pending || unchanged}
          onClick={onAssign}
          className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {pending ? "Saving…" : currentActiveSfaId ? "Reassign" : "Assign"}
        </button>
      </div>
      {feedback ? (
        <p
          role={feedback.ok ? "status" : "alert"}
          className={`text-xs ${feedback.ok ? "text-green-700" : "text-red-700"}`}
        >
          {feedback.message}
        </p>
      ) : null}
    </div>
  );
}
