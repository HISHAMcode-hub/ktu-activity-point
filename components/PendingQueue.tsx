"use client";

import { useState, useTransition } from "react";
import { decideSubmission, type Decision } from "../app/sfa/actions";
import { submissionMaximum } from "../lib/scoring";
import { EmptyState } from "./ui/EmptyState";

export type Pending = {
  id: string;
  student_id: string;
  activity_head_id: string;
  activity_name: string;
  organiser: string;
  activity_date: string;
  certificate_id: string | null;
  description: string;
  evidence_url: string;
  units: number | null;
  previousApprovedUnits?: number;
  previousAwardedPoints?: number;
  activity_date_outside_study_period: boolean;
  students: { student_identifier: string; profiles: { full_name: string } | null };
  activity_heads: {
    code: string;
    name: string;
    is_active: boolean;
    max_points_per_student: number | null;
    activity_groups?: { code: string; name: string } | null;
    point_rules: { fixed_points: number | null; points_per_unit: number | null; max_units_per_student: number | null } | null;
  };
  point_rule_options: { option_label: string; points: number } | null;
};

const FIELD = "mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-base font-normal";

function maxPoints(s: Pending): number | null {
  const rule = s.activity_heads.point_rules;
  return submissionMaximum({
    headActive: s.activity_heads.is_active,
    optionPoints: s.point_rule_options?.points,
    fixedPoints: rule?.fixed_points,
    pointsPerUnit: rule?.points_per_unit,
    maxUnitsPerStudent: rule?.max_units_per_student,
    units: s.units,
    headCap: s.activity_heads.max_points_per_student,
    previousApprovedUnits: s.previousApprovedUnits,
    previousAwardedPoints: s.previousAwardedPoints,
  });
}

export function PendingQueue({ items }: { items: Pending[] }) {
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [headFilter, setHeadFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [points, setPoints] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();

  const groups = [...new Map(
    items
      .map((s) => s.activity_heads.activity_groups)
      .filter((g): g is { code: string; name: string } => Boolean(g))
      .map((g) => [g.code, g]),
  ).values()].sort((a, b) => a.code.localeCompare(b.code));

  const heads = [...new Map(
    items
      .filter((s) => !groupFilter || s.activity_heads.activity_groups?.code === groupFilter)
      .map((s) => [s.activity_head_id, { id: s.activity_head_id, code: s.activity_heads.code, name: s.activity_heads.name }]),
  ).values()].sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));

  const hasFilters = Boolean(query.trim() || groupFilter || headFilter || fromDate || toDate);

  const q = query.trim().toLowerCase();
  const visible = items.filter((s) => {
    if (groupFilter && s.activity_heads.activity_groups?.code !== groupFilter) return false;
    if (headFilter && s.activity_head_id !== headFilter) return false;
    if (fromDate && s.activity_date < fromDate) return false;
    if (toDate && s.activity_date > toDate) return false;
    if (!q) return true;
    return `${s.students.profiles?.full_name ?? ""} ${s.students.student_identifier} ${s.activity_name} ${s.activity_heads.code} ${s.activity_heads.name}`
      .toLowerCase()
      .includes(q);
  });
  const selected = items.find((s) => s.id === selectedId);

  function clearFilters() {
    setQuery("");
    setGroupFilter("");
    setHeadFilter("");
    setFromDate("");
    setToDate("");
  }

  function select(s: Pending) {
    setSelectedId(s.id);
    const maximum = maxPoints(s);
    setPoints(maximum === null ? "" : String(maximum));
    setReason("");
    setMessage("");
  }

  function decide(status: Decision) {
    if (!selected) return;
    const maximum = maxPoints(selected);
    if (status === "approved" && maximum === null) {
      return setMessage("Approval is unavailable because this activity has no active scoring rule.");
    }
    if (status === "approved" && points.trim() === "") return setMessage("Enter the points to award.");
    const reduced = status === "approved" && Number(points) < maximum!;
    if ((status !== "approved" || reduced) && !reason.trim()) return setMessage("A reason is required.");
    start(async () => {
      const res = await decideSubmission(selected.id, status, reason, status === "approved" ? Number(points) : null);
      setMessage(res.message);
      if (res.ok) setSelectedId(null);
    });
  }

  const button = (status: Decision, label: string, color: string) => (
    <button type="button" disabled={pending || (status === "approved" && (!selected || maxPoints(selected) === null))} onClick={() => decide(status)} className={`rounded-md px-4 py-2 text-sm font-medium text-white disabled:opacity-60 ${color}`}>
      {label}
    </button>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="min-w-0">
        <div className="mb-3 space-y-2">
          <input aria-label="Search" placeholder="Search student or activity" value={query} onChange={(e) => setQuery(e.target.value)} className={`${FIELD} bg-white`} />
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="block text-xs font-medium text-slate-600">
              Group
              <select
                aria-label="Filter by group"
                value={groupFilter}
                onChange={(e) => {
                  setGroupFilter(e.target.value);
                  setHeadFilter("");
                }}
                className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-normal text-slate-900"
              >
                <option value="">All groups</option>
                {groups.map((g) => (
                  <option key={g.code} value={g.code}>{g.name}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-600">
              Activity head
              <select
                aria-label="Filter by activity head"
                value={headFilter}
                onChange={(e) => setHeadFilter(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-normal text-slate-900"
              >
                <option value="">All heads</option>
                {heads.map((h) => (
                  <option key={h.id} value={h.id}>{h.code} {h.name}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-600">
              From date
              <input
                type="date"
                aria-label="Filter from date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-normal text-slate-900"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600">
              To date
              <input
                type="date"
                aria-label="Filter to date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-normal text-slate-900"
              />
            </label>
          </div>
          {hasFilters ? (
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Showing {visible.length} of {items.length}</span>
              <button type="button" onClick={clearFilters} className="font-medium text-blue-700 underline">
                Clear filters
              </button>
            </div>
          ) : null}
        </div>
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
            {maxPoints(selected) === null ? (
              <p role="status" className="text-amber-800">Approval is unavailable because this activity has no active scoring rule.</p>
            ) : (
              <label className="block font-medium">
                Points (maximum {maxPoints(selected)})
                <input type="number" min="0" max={maxPoints(selected)!} value={points} onChange={(e) => setPoints(e.target.value)} className={FIELD} />
              </label>
            )}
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
