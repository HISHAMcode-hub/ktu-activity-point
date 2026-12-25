"use client";

import { useState, useTransition } from "react";
import { decideSubmission } from "../app/sfa/actions";
import { EmptyState } from "./ui/EmptyState";

export type ApprovedItem = {
  id: string;
  activity_name: string;
  organiser: string;
  activity_date: string;
  awarded_points: number | null;
  evidence_url: string;
  students: { student_identifier: string; profiles: { full_name: string } | null };
  activity_heads: { code: string; name: string };
};

export function ApprovedList({ items }: { items: ApprovedItem[] }) {
  const [query, setQuery] = useState("");
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();

  const q = query.trim().toLowerCase();
  const visible = items.filter((s) =>
    `${s.students.profiles?.full_name ?? ""} ${s.students.student_identifier} ${s.activity_name} ${s.activity_heads.code} ${s.activity_heads.name}`
      .toLowerCase()
      .includes(q),
  );

  function onRevoke(id: string) {
    if (!reason.trim()) {
      setFeedback({ ok: false, message: "A reason is required to revoke approved points." });
      return;
    }
    setFeedback(null);
    start(async () => {
      const res = await decideSubmission(id, "revoked", reason, null);
      setFeedback(res);
      if (res.ok) {
        setRevokingId(null);
        setReason("");
      }
    });
  }

  return (
    <div className="space-y-4">
      <input
        aria-label="Search approved submissions"
        placeholder="Search student, register number, or activity"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="block w-full max-w-md rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
      />
      {feedback ? (
        <p role={feedback.ok ? "status" : "alert"} className={`text-sm ${feedback.ok ? "text-green-800" : "text-red-700"}`}>
          {feedback.message}
        </p>
      ) : null}
      {visible.length === 0 ? (
        <EmptyState message="No approved submissions match your search." />
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white text-sm">
          {visible.map((item) => (
            <li key={item.id} className="space-y-2 px-4 py-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">{item.activity_name}</p>
                  <p className="text-slate-600">
                    {item.students.profiles?.full_name ?? "Unknown student"} ({item.students.student_identifier}) · {item.activity_heads.code} {item.activity_heads.name}
                  </p>
                  <p className="text-slate-600">{item.organiser}, {item.activity_date}</p>
                  <a href={item.evidence_url} target="_blank" rel="noopener noreferrer" className="inline-block text-blue-700 underline">
                    Open certificate
                  </a>
                </div>
                <div className="text-right">
                  <p className="font-medium text-green-800">{item.awarded_points ?? 0} points</p>
                  <button
                    type="button"
                    onClick={() => {
                      setRevokingId(revokingId === item.id ? null : item.id);
                      setReason("");
                      setFeedback(null);
                    }}
                    className="mt-1 text-xs font-medium text-red-700 underline"
                  >
                    {revokingId === item.id ? "Cancel" : "Revoke"}
                  </button>
                </div>
              </div>
              {revokingId === item.id ? (
                <div className="space-y-2 rounded-md border border-red-200 bg-red-50 p-3">
                  <label className="block text-xs font-medium text-red-900">
                    Reason for revoking (required)
                    <textarea
                      rows={2}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="mt-1 block w-full rounded-md border border-red-300 bg-white px-2.5 py-1.5 text-sm text-slate-900"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => onRevoke(item.id)}
                    className="rounded-md bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-60"
                  >
                    {pending ? "Revoking…" : "Confirm revoke"}
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
