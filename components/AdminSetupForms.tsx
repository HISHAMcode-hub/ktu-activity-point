"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import {
  createAcademicBatch,
  createDepartment,
  toggleBatchActive,
  toggleDepartmentActive,
  type AdminResult,
} from "../app/admin/actions";

export type DepartmentItem = {
  id: string;
  name: string;
  code: string;
  is_active: boolean;
};

export type BatchItem = {
  id: string;
  department_id: string;
  batch_year: number;
  start_year: number;
  expected_graduation_year: number | null;
  is_active: boolean;
};

const FIELD = "mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900";

export function AdminSetupForms({
  departments,
  batches,
}: {
  departments: DepartmentItem[];
  batches: BatchItem[];
}) {
  const router = useRouter();
  const [deptFeedback, setDeptFeedback] = useState<AdminResult | null>(null);
  const [batchFeedback, setBatchFeedback] = useState<AdminResult | null>(null);
  const [pending, start] = useTransition();

  const deptById = new Map(departments.map((d) => [d.id, d]));

  function onAddDepartment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setDeptFeedback(null);
    start(async () => {
      const res = await createDepartment(data);
      setDeptFeedback(res);
      if (res.ok) {
        form.reset();
        router.refresh();
      }
    });
  }

  function onToggleDepartment(id: string, nextActive: boolean) {
    setDeptFeedback(null);
    start(async () => {
      const res = await toggleDepartmentActive(id, nextActive);
      setDeptFeedback(res);
      if (res.ok) router.refresh();
    });
  }

  function onAddBatch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setBatchFeedback(null);
    start(async () => {
      const res = await createAcademicBatch(data);
      setBatchFeedback(res);
      if (res.ok) {
        form.reset();
        router.refresh();
      }
    });
  }

  function onToggleBatch(id: string, nextActive: boolean) {
    setBatchFeedback(null);
    start(async () => {
      const res = await toggleBatchActive(id, nextActive);
      setBatchFeedback(res);
      if (res.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      <section aria-labelledby="departments-heading" className="space-y-4">
        <h2 id="departments-heading" className="text-lg font-semibold">Departments</h2>
        <form onSubmit={onAddDepartment} className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-3 sm:items-end">
          <label className="block text-sm font-medium">
            Department name
            <input name="name" required placeholder="Computer Science and Engineering" className={FIELD} />
          </label>
          <label className="block text-sm font-medium">
            Code
            <input name="code" required placeholder="CSE" className={FIELD} />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            Add department
          </button>
        </form>
        {deptFeedback ? (
          <p role={deptFeedback.ok ? "status" : "alert"} className={`text-sm ${deptFeedback.ok ? "text-green-800" : "text-red-700"}`}>
            {deptFeedback.message}
          </p>
        ) : null}
        {departments.length === 0 ? (
          <p className="text-sm text-slate-600">No departments yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white text-sm">
            {departments.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div>
                  <span className="font-medium text-slate-900">{d.name}</span>{" "}
                  <span className="font-mono text-xs text-slate-600">({d.code})</span>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                      d.is_active ? "bg-green-50 text-green-800 ring-green-200" : "bg-slate-100 text-slate-700 ring-slate-200"
                    }`}
                  >
                    {d.is_active ? "Active" : "Inactive"}
                  </span>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => onToggleDepartment(d.id, !d.is_active)}
                    className="text-xs font-medium text-blue-700 underline disabled:opacity-60"
                  >
                    {d.is_active ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="batches-heading" className="space-y-4">
        <h2 id="batches-heading" className="text-lg font-semibold">Academic batches</h2>
        <form onSubmit={onAddBatch} className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
          <label className="block text-sm font-medium">
            Department
            <select name="departmentId" required className={FIELD}>
              <option value="">Select…</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Batch year
            <input name="batchYear" type="number" required min="1900" max="2200" placeholder="2025" className={FIELD} />
          </label>
          <label className="block text-sm font-medium">
            Start year
            <input name="startYear" type="number" required min="1900" max="2200" placeholder="2025" className={FIELD} />
          </label>
          <label className="block text-sm font-medium">
            Graduation year
            <input name="expectedGraduationYear" type="number" min="1900" max="2300" placeholder="2029" className={FIELD} />
          </label>
          <button
            type="submit"
            disabled={pending || departments.length === 0}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            Add batch
          </button>
        </form>
        {batchFeedback ? (
          <p role={batchFeedback.ok ? "status" : "alert"} className={`text-sm ${batchFeedback.ok ? "text-green-800" : "text-red-700"}`}>
            {batchFeedback.message}
          </p>
        ) : null}
        {batches.length === 0 ? (
          <p className="text-sm text-slate-600">No academic batches yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white text-sm">
            {batches.map((b) => {
              const dept = deptById.get(b.department_id);
              return (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <span className="font-medium text-slate-900">
                      {dept ? dept.code : "Unknown"} {b.batch_year}
                    </span>
                    <span className="ml-2 text-slate-600">
                      ({b.start_year}–{b.expected_graduation_year ?? "TBD"})
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                        b.is_active ? "bg-green-50 text-green-800 ring-green-200" : "bg-slate-100 text-slate-700 ring-slate-200"
                      }`}
                    >
                      {b.is_active ? "Active" : "Inactive"}
                    </span>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => onToggleBatch(b.id, !b.is_active)}
                      className="text-xs font-medium text-blue-700 underline disabled:opacity-60"
                    >
                      {b.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
