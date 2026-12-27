"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateActivityHead, updateGroupPointLimit, type AdminResult } from "../app/admin/actions";

export type GroupLimitRow = {
  id: string;
  groupName: string;
  category: "regular" | "lateral" | "pwd";
  minimumPoints: number;
  capPoints: number | null;
};

export type ActivityHeadRuleRow = {
  id: string;
  groupCode: string;
  groupName: string;
  code: string;
  name: string;
  maxPoints: number | null;
  isActive: boolean;
  ruleSummary: string;
};

const CATEGORY_LABELS: Record<GroupLimitRow["category"], string> = {
  regular: "Regular",
  lateral: "Lateral entry",
  pwd: "PwD",
};

function GroupLimitControl({ row }: { row: GroupLimitRow }) {
  const router = useRouter();
  const [cap, setCap] = useState(row.capPoints === null ? "" : String(row.capPoints));
  const [feedback, setFeedback] = useState<AdminResult | null>(null);
  const [pending, start] = useTransition();

  function onSave() {
    setFeedback(null);
    start(async () => {
      const res = await updateGroupPointLimit(row.id, cap);
      setFeedback(res);
      if (res.ok) router.refresh();
    });
  }

  return (
    <tr className="align-top">
      <td data-label="Group" className="px-4 py-3 font-medium text-slate-900">{row.groupName}</td>
      <td data-label="Category" className="px-4 py-3 text-slate-700">{CATEGORY_LABELS[row.category]}</td>
      <td data-label="Minimum" className="px-4 py-3 text-slate-700">{row.minimumPoints}</td>
      <td data-label="Cap points" className="px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="number"
            min={row.minimumPoints}
            step="any"
            aria-label={`Cap for ${row.groupName} ${CATEGORY_LABELS[row.category]}`}
            placeholder="Unconfirmed (NULL)"
            value={cap}
            disabled={pending}
            onChange={(e) => {
              setCap(e.target.value);
              setFeedback(null);
            }}
            className="w-40 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 disabled:opacity-60"
          />
          <button
            type="button"
            disabled={pending}
            onClick={onSave}
            className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save"}
          </button>
        </div>
        {feedback ? (
          <p role={feedback.ok ? "status" : "alert"} className={`mt-1 text-xs ${feedback.ok ? "text-green-700" : "text-red-700"}`}>
            {feedback.message}
          </p>
        ) : null}
      </td>
    </tr>
  );
}

function ActivityHeadRow({ row }: { row: ActivityHeadRuleRow }) {
  const router = useRouter();
  const [maxPoints, setMaxPoints] = useState(row.maxPoints === null ? "" : String(row.maxPoints));
  const [isActive, setIsActive] = useState(row.isActive);
  const [feedback, setFeedback] = useState<AdminResult | null>(null);
  const [pending, start] = useTransition();

  function onSave(nextActive = isActive) {
    setFeedback(null);
    start(async () => {
      const res = await updateActivityHead(row.id, nextActive, maxPoints);
      setFeedback(res);
      if (res.ok) {
        setIsActive(nextActive);
        router.refresh();
      }
    });
  }

  return (
    <tr className="align-top">
      <td data-label="Code" className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700">{row.code}</td>
      <td data-label="Activity head" className="px-4 py-3">
        <p className="font-medium text-slate-900">{row.name}</p>
        <p className="text-xs text-slate-500">{row.groupName} · {row.ruleSummary}</p>
      </td>
      <td data-label="Max / student" className="px-4 py-3">
        <input
          type="number"
          min="0"
          step="any"
          aria-label={`Max points for ${row.code}`}
          placeholder="Group cap"
          value={maxPoints}
          disabled={pending}
          onChange={(e) => {
            setMaxPoints(e.target.value);
            setFeedback(null);
          }}
          className="w-28 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 disabled:opacity-60"
        />
      </td>
      <td data-label="Status" className="px-4 py-3">
        <button
          type="button"
          disabled={pending}
          onClick={() => onSave(!isActive)}
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset disabled:opacity-60 ${
            isActive
              ? "bg-green-50 text-green-800 ring-green-200 hover:bg-green-100"
              : "bg-amber-50 text-amber-800 ring-amber-200 hover:bg-amber-100"
          }`}
        >
          {isActive ? "Active" : "Inactive"}
        </button>
      </td>
      <td data-label="Action" className="px-4 py-3">
        <button
          type="button"
          disabled={pending}
          onClick={() => onSave(isActive)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save max"}
        </button>
        {feedback ? (
          <p role={feedback.ok ? "status" : "alert"} className={`mt-1 text-xs ${feedback.ok ? "text-green-700" : "text-red-700"}`}>
            {feedback.message}
          </p>
        ) : null}
      </td>
    </tr>
  );
}

export function AdminRulesManager({
  limits,
  heads,
}: {
  limits: GroupLimitRow[];
  heads: ActivityHeadRuleRow[];
}) {
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState("");

  const groups = [...new Map(heads.map((h) => [h.groupCode, h.groupName])).entries()].sort((a, b) =>
    a[0].localeCompare(b[0]),
  );

  const q = query.trim().toLowerCase();
  const visibleHeads = heads.filter((h) => {
    if (groupFilter && h.groupCode !== groupFilter) return false;
    if (!q) return true;
    return `${h.code} ${h.name} ${h.groupName} ${h.ruleSummary}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-8">
      <section aria-labelledby="limits-heading" className="space-y-3">
        <div>
          <h2 id="limits-heading" className="text-lg font-semibold">Group point limits</h2>
          <p className="text-sm text-slate-600">
            Leave cap blank (`NULL`) while lateral-entry or PwD caps await SFA confirmation (decision #5).
          </p>
        </div>
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="stack w-full divide-y divide-slate-200 text-left text-sm md:min-w-[600px]">
            <thead className="bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3">Group</th>
                <th scope="col" className="px-4 py-3">Category</th>
                <th scope="col" className="px-4 py-3">Minimum</th>
                <th scope="col" className="px-4 py-3">Cap points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {limits.map((row) => (
                <GroupLimitControl key={row.id} row={row} />
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="heads-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="heads-heading" className="text-lg font-semibold">Activity heads ({visibleHeads.length})</h2>
            <p className="text-sm text-slate-600">
              Toggle heads (such as 2.12 and 2.21 once decision #4 is confirmed) or update per-student head caps.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter by group"
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
            >
              <option value="">All groups</option>
              {groups.map(([code, name]) => (
                <option key={code} value={code}>{name}</option>
              ))}
            </select>
            <input
              aria-label="Search activity heads"
              placeholder="Search code or activity"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-56 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm"
            />
          </div>
        </div>
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="stack w-full divide-y divide-slate-200 text-left text-sm md:min-w-[760px]">
            <thead className="bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3">Code</th>
                <th scope="col" className="px-4 py-3">Activity head</th>
                <th scope="col" className="px-4 py-3">Max / student</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleHeads.map((row) => (
                <ActivityHeadRow key={row.id} row={row} />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
