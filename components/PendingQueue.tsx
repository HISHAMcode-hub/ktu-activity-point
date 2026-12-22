"use client";

import { useState } from "react";
import type { Submission } from "../types/domain";
import { EmptyState } from "./ui/EmptyState";

type Decision = "approve" | "needs_fix" | "reject";

export function PendingQueue({ initial }: { initial: Submission[] }) {
  const [items, setItems] = useState(initial);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [points, setPoints] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const q = query.trim().toLowerCase();
  const visible = items.filter(
    (s) =>
      (group === "all" || String(s.group) === group) &&
      (!q || `${s.studentName} ${s.eventName} ${s.head}`.toLowerCase().includes(q)),
  );
  const selected = items.find((s) => s.id === selectedId) ?? null;

  function select(id: string) {
    setSelectedId(id);
    setPoints("");
    setReason("");
    setError("");
    setNotice("");
  }

  function decide(decision: Decision) {
    if (!selected) return;
    if (decision === "approve") {
      const n = Number(points);
      if (points.trim() === "" || !Number.isFinite(n) || n < 0) {
        setError("Enter the points to award (0 or more).");
        return;
      }
    } else if (!reason.trim()) {
      setError("A reason is required.");
      return;
    }
    // TODO(Dev A): call decideSubmission through a server action. Until then
    // the decision only changes this screen.
    setItems((prev) => prev.filter((s) => s.id !== selected.id));
    setNotice(`Recorded on screen only: ${selected.eventName} (${decision.replace("_", " ")}).`);
    setSelectedId(null);
    setError("");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section>
        <div className="mb-3 flex flex-wrap gap-2">
          <input
            aria-label="Search"
            placeholder="Search student, event or head"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <select aria-label="Group" value={group} onChange={(e) => setGroup(e.target.value)} className="rounded-md border border-slate-300 px-3 py-2 text-sm">
            <option value="all">All groups</option>
            <option value="1">Group 1</option>
            <option value="2">Group 2</option>
            <option value="3">Group 3</option>
          </select>
        </div>
        {notice ? <p role="status" className="mb-3 rounded-md bg-green-50 px-3 py-2 text-sm text-green-800 ring-1 ring-inset ring-green-200">{notice}</p> : null}
        {visible.length === 0 ? (
          <EmptyState message="Nothing is waiting for review." />
        ) : (
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
            {visible.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => select(s.id)}
                  aria-pressed={s.id === selectedId}
                  className={`block w-full px-4 py-3 text-left text-sm hover:bg-slate-50 ${s.id === selectedId ? "bg-blue-50" : ""}`}
                >
                  <p className="font-medium">{s.eventName}</p>
                  <p className="text-slate-600">
                    {s.studentName} · Group {s.group} · {s.activityDate}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        {!selected ? (
          <p className="text-sm text-slate-600">Select a submission to review it.</p>
        ) : (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">{selected.eventName}</h2>
              <p className="text-sm text-slate-600">{selected.studentName}</p>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <dt className="text-slate-500">Head</dt>
              <dd>{selected.head}</dd>
              <dt className="text-slate-500">Level</dt>
              <dd>{selected.level}</dd>
              <dt className="text-slate-500">Organizer</dt>
              <dd>{selected.organizer}</dd>
              <dt className="text-slate-500">Date</dt>
              <dd>{selected.activityDate}</dd>
              <dt className="text-slate-500">Certificate ID</dt>
              <dd>{selected.certificateId ?? "None"}</dd>
              <dt className="text-slate-500">Description</dt>
              <dd>{selected.description}</dd>
            </dl>
            <a href={selected.driveLink} target="_blank" rel="noopener noreferrer" className="inline-block text-sm text-blue-700 underline">
              Open certificate in a new tab
            </a>
            <div>
              <label htmlFor="points" className="mb-1 block text-sm font-medium">
                Points (for approval)
              </label>
              <input id="points" inputMode="numeric" value={points} onChange={(e) => setPoints(e.target.value)} className="w-32 rounded-md border border-slate-300 px-3 py-2 text-sm" />
              {/* TODO(Dev A): prefill with the points suggested by the rule (FR-11);
                  an adjustment away from the rule needs a note. */}
            </div>
            <div>
              <label htmlFor="reason" className="mb-1 block text-sm font-medium">
                Reason (for needs fix or reject)
              </label>
              <textarea id="reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
            </div>
            {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => decide("approve")} className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">
                Approve
              </button>
              <button type="button" onClick={() => decide("needs_fix")} className="rounded-md bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-600">
                Needs fix
              </button>
              <button type="button" onClick={() => decide("reject")} className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">
                Reject
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
