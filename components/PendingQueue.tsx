"use client";

import { useState, useTransition } from "react";
import { decideSubmission, type Decision } from "../app/sfa/actions";
import { EmptyState } from "./ui/EmptyState";

export type Pending = {
  id: string;
  activity_name: string;
  organiser: string;
  activity_date: string;
  certificate_id: string | null;
  description: string;
  evidence_url: string;
  units: number | null;
  activity_date_outside_study_period: boolean;
  students: { student_identifier: string; profiles: { full_name: string } | null };
  activity_heads: {
    code: string;
    name: string;
    max_points_per_student: number | null;
    point_rules: { fixed_points: number | null; points_per_unit: number | null } | null;
  };
  point_rule_options: { option_label: string; points: number } | null;
};

const FIELD = "mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-base font-normal";

function maxPoints(s: Pending) {
  const rule = s.activity_heads.point_rules;
  const points = s.point_rule_options?.points ?? rule?.fixed_points ?? (rule?.points_per_unit ?? 0) * (s.units ?? 0);
  return Math.min(points, s.activity_heads.max_points_per_student ?? points);
}

export function PendingQueue({ items }: { items: Pending[] }) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [points, setPoints] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();

  const q = query.trim().toLowerCase();
  const visible = items.filter((s) =>
    `${s.students.profiles?.full_name} ${s.students.student_identifier} ${s.activity_name} ${s.activity_heads.name}`
      .toLowerCase()
      .includes(q),
  );
  const selected = items.find((s) => s.id === selectedId);

  function select(s: Pending) {
    setSelectedId(s.id);
    setPoints(String(maxPoints(s)));
    setReason("");
    setMessage("");
  }

  function decide(status: Decision) {
    if (!selected) return;
    if (status === "approved" && points.trim() === "") return setMessage("Enter the points to award.");
    const reduced = status === "approved" && Number(points) < maxPoints(selected);
    if ((status !== "approved" || reduced) && !reason.trim()) return setMessage("A reason is required.");
    start(async () => {
      const res = await decideSubmission(selected.id, status, reason, status === "approved" ? Number(points) : null);
      setMessage(res.message);
      if (res.ok) setSelectedId(null);
    });
  }

  const button = (status: Decision, label: string, color: string) => (
    <button type="button" disabled={pending} onClick={() => decide(status)} className={`rounded-md px-4 py-2 text-sm font-medium text-white disabled:opacity-60 ${color}`}>
      {label}
    </button>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="min-w-0">
        <input aria-label="Search" placeholder="Search student or activity" value={query} onChange={(e) => setQuery(e.target.value)} className={`${FIELD} mb-3 bg-white`} />
        {visible.length === 0 ? (
          <EmptyState message="Nothing is waiting for review." />
        ) : (
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white text-sm">
            {visible.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => select(s)} aria-pressed={s.id === selectedId} className={`block w-full px-4 py-3 text-left ${s.id === selectedId ? "bg-blue-50" : ""}`}>
                  <span className="block font-medium">{s.activity_name}</span>
                  <span className="text-slate-600">{s.students.profiles?.full_name}, {s.activity_date}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="min-w-0 space-y-3 rounded-lg border border-slate-200 bg-white p-4 text-sm md:p-5">
        {message && <p role="status" className="font-medium">{message}</p>}
        {!selected ? (
          <p className="text-slate-600">Select a submission to review it.</p>
        ) : (
          <>
            <h2 className="text-lg font-semibold">{selected.activity_name}</h2>
            <p>{selected.students.profiles?.full_name} ({selected.students.student_identifier})</p>
            <p>{selected.activity_heads.code} {selected.activity_heads.name}</p>
            {selected.point_rule_options && <p>Level or category: {selected.point_rule_options.option_label}</p>}
            {selected.units && <p>Hours: {selected.units}</p>}
            <p>Organizer: {selected.organiser}</p>
            <p>Date: {selected.activity_date}</p>
            <p>Certificate ID: {selected.certificate_id ?? "None"}</p>
            <p className="break-words">{selected.description}</p>
            {selected.activity_date_outside_study_period && <p className="text-red-700">The date is outside the study period.</p>}
            <a href={selected.evidence_url} target="_blank" rel="noopener noreferrer" className="inline-block text-blue-700 underline">Open certificate in a new tab</a>
            <label className="block font-medium">
              Points (maximum {maxPoints(selected)})
              <input type="number" min="0" max={maxPoints(selected)} value={points} onChange={(e) => setPoints(e.target.value)} className={FIELD} />
            </label>
            <label className="block font-medium">
              Reason (for needs fix, reject or reduced points)
              <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className={FIELD} />
            </label>
            <div className="flex flex-wrap gap-2">
              {button("approved", "Approve", "bg-green-700")}
              {button("needs_fix", "Needs fix", "bg-amber-700")}
              {button("rejected", "Reject", "bg-red-700")}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
