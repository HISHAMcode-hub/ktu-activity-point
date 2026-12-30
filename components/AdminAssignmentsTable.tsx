"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { removeStudentSfa } from "../app/admin/actions";
import { AdminSfaAssignmentControl, type SfaOption } from "./AdminSfaAssignmentControl";
import { EmptyState } from "./ui/EmptyState";

export type AssignedSfaBadge = {
  id: string;
  name: string;
  isActive: boolean;
};

export type AdminStudentTableRow = {
  id: string;
  name: string;
  email: string;
  identifier: string;
  batchLabel: string;
  categoryLabel: string;
  isActive: boolean;
  assignedSfas: AssignedSfaBadge[];
  hasActiveSfa: boolean;
};

function AssignedSfaChips({
  studentId,
  studentName,
  sfas,
}: {
  studentId: string;
  studentName: string;
  sfas: AssignedSfaBadge[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  if (sfas.length === 0) {
    return <span className="text-amber-800">Unassigned</span>;
  }

  function onRemove(sfaId: string) {
    setError("");
    start(async () => {
      const res = await removeStudentSfa(studentId, sfaId);
      if (res.ok) {
        router.refresh();
      } else {
        setError(res.message);
      }
    });
  }

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap gap-1.5">
        {sfas.map((sfa) => (
          <span
            key={sfa.id}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
              sfa.isActive
                ? "bg-slate-100 text-slate-800 ring-slate-200"
                : "bg-amber-50 text-amber-800 ring-amber-200"
            }`}
          >
            <span>{sfa.isActive ? sfa.name : `${sfa.name} (inactive)`}</span>
            <button
              type="button"
              disabled={pending}
              aria-label={`Remove ${sfa.name} from ${studentName}`}
              onClick={() => onRemove(sfa.id)}
              className="rounded-full px-0.5 text-slate-500 hover:text-red-700 disabled:opacity-50"
            >
              ×
            </button>
          </span>
        ))}
      </div>
      {error ? <p role="alert" className="text-xs text-red-700">{error}</p> : null}
    </div>
  );
}

export function AdminAssignmentsTable({
  rows,
  activeSfas,
}: {
  rows: AdminStudentTableRow[];
  activeSfas: SfaOption[];
}) {
  const [query, setQuery] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [assignmentFilter, setAssignmentFilter] = useState<"" | "assigned" | "unassigned">("");
  const [statusFilter, setStatusFilter] = useState<"" | "active" | "inactive">("");

  const batches = [...new Set(rows.map((r) => r.batchLabel))].sort((a, b) => a.localeCompare(b));
  const hasFilters = Boolean(query.trim() || batchFilter || assignmentFilter || statusFilter);

  const q = query.trim().toLowerCase();
  const visible = rows.filter((row) => {
    if (batchFilter && row.batchLabel !== batchFilter) return false;
    if (assignmentFilter === "assigned" && !row.hasActiveSfa) return false;
    if (assignmentFilter === "unassigned" && row.hasActiveSfa) return false;
    if (statusFilter === "active" && !row.isActive) return false;
    if (statusFilter === "inactive" && row.isActive) return false;
    if (!q) return true;
    const sfaNames = row.assignedSfas.map((s) => s.name).join(" ");
    return `${row.name} ${row.email} ${row.identifier} ${row.batchLabel} ${sfaNames}`
      .toLowerCase()
      .includes(q);
  });

  function clearFilters() {
    setQuery("");
    setBatchFilter("");
    setAssignmentFilter("");
    setStatusFilter("");
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <input
          aria-label="Search students"
          placeholder="Search name, email, ID, or SFA"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
        />
        <select
          aria-label="Filter by batch"
          value={batchFilter}
          onChange={(e) => setBatchFilter(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900"
        >
          <option value="">All batches</option>
          {batches.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
        <select
          aria-label="Filter by assignment status"
          value={assignmentFilter}
          onChange={(e) => setAssignmentFilter(e.target.value as "" | "assigned" | "unassigned")}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900"
        >
          <option value="">All assignments</option>
          <option value="assigned">Assigned (active SFA)</option>
          <option value="unassigned">Unassigned / inactive SFA</option>
        </select>
        <select
          aria-label="Filter by account status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "" | "active" | "inactive")}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {hasFilters ? (
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>Showing {visible.length} of {rows.length} students</span>
          <button type="button" onClick={clearFilters} className="font-medium text-blue-700 underline">
            Clear filters
          </button>
        </div>
      ) : null}

      {visible.length === 0 ? (
        <EmptyState message="No students match your filters." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="stack w-full divide-y divide-slate-200 text-left text-sm md:min-w-[960px]">
            <thead className="bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3">Student</th>
                <th scope="col" className="px-4 py-3">Email</th>
                <th scope="col" className="px-4 py-3">Identifier</th>
                <th scope="col" className="px-4 py-3">Batch</th>
                <th scope="col" className="px-4 py-3">Category</th>
                <th scope="col" className="px-4 py-3">Assigned SFAs</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Add SFA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((row) => (
                <tr key={row.id} className="align-top">
                  <td data-label="Student" className="px-4 py-3 font-medium text-slate-900">{row.name}</td>
                  <td data-label="Email" className="px-4 py-3 text-slate-700">{row.email}</td>
                  <td data-label="Identifier" className="px-4 py-3 font-mono text-xs text-slate-700">{row.identifier}</td>
                  <td data-label="Batch" className="px-4 py-3 text-slate-700">{row.batchLabel}</td>
                  <td data-label="Category" className="px-4 py-3 text-slate-700">{row.categoryLabel}</td>
                  <td data-label="Assigned SFAs" className="px-4 py-3">
                    <AssignedSfaChips studentId={row.id} studentName={row.name} sfas={row.assignedSfas} />
                  </td>
                  <td data-label="Status" className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                        row.isActive
                          ? "bg-green-50 text-green-800 ring-green-200"
                          : "bg-slate-100 text-slate-700 ring-slate-200"
                      }`}
                    >
                      {row.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td data-label="Add SFA" className="px-4 py-3">
                    <AdminSfaAssignmentControl
                      studentId={row.id}
                      studentName={row.name}
                      assignedSfaIds={row.assignedSfas.filter((s) => s.isActive).map((s) => s.id)}
                      sfas={activeSfas}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
