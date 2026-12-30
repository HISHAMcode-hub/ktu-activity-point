"use client";

import { createClient } from "../lib/supabase/client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import {
  saveStudentRecord,
  setProfileActive,
  setProfileRole,
  type AdminResult,
} from "../app/admin/actions";
import type { AppRole } from "../lib/auth";

export type ManagedProfile = {
  id: string;
  full_name: string;
  email: string;
  role: AppRole;
  is_active: boolean;
};

export type ManagedStudent = {
  id: string;
  profile_id: string;
  academic_batch_id: string;
  student_identifier: string;
  category: "regular" | "lateral" | "pwd";
  joining_date: string | null;
  expected_graduation_date: string | null;
};

export type BatchOption = {
  id: string;
  label: string;
};

const FIELD = "mt-1 block w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900";

export function AdminAccountsManager({
  selfProfileId,
  profiles,
  students,
  batches,
}: {
  selfProfileId: string;
  profiles: ManagedProfile[];
  students: ManagedStudent[];
  batches: BatchOption[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<AdminResult | null>(null);
  const [pending, start] = useTransition();

  const studentByProfileId = new Map(students.map((s) => [s.profile_id, s]));
  const unlinkedStudentProfiles = profiles.filter(
    (p) => p.role === "student" && !studentByProfileId.has(p.id),
  );
  const editingStudent = students.find((s) => s.id === editingStudentId) ?? null;

  const q = query.trim().toLowerCase();
  const visibleProfiles = profiles.filter((p) => {
    const student = studentByProfileId.get(p.id);
    return `${p.full_name} ${p.email} ${p.role} ${student?.student_identifier ?? ""}`
      .toLowerCase()
      .includes(q);
  });

  function onSaveStudent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setFeedback(null);
    start(async () => {
      const res = await saveStudentRecord(data);
      setFeedback(res);
      if (res.ok) {
        form.reset();
        setEditingStudentId(null);
        router.refresh();
      }
    });
  }

  function onRoleChange(profileId: string, role: AppRole) {
    setFeedback(null);
    start(async () => {
      const res = await setProfileRole(profileId, role);
      setFeedback(res);
      if (res.ok) router.refresh();
    });
  }

  function onDelete(profileId: string, email: string) {
    const typed = window.prompt(`This permanently deletes the account and any activity records. Type ${email} to confirm.`);
    if (typed?.trim() !== email) return;
    setFeedback(null);
    start(async () => {
      const { error } = await createClient().rpc("admin_delete_account", { p_profile_id: profileId });
      setFeedback(error ? { ok: false, message: error.message } : { ok: true, message: "Account deleted." });
      if (!error) router.refresh();
    });
  }

  function onToggleActive(profileId: string, nextActive: boolean) {
    setFeedback(null);
    start(async () => {
      const res = await setProfileActive(profileId, nextActive);
      setFeedback(res);
      if (res.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      {feedback ? (
        <p role={feedback.ok ? "status" : "alert"} className={`rounded-md border p-3 text-sm ${feedback.ok ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>
          {feedback.message}
        </p>
      ) : null}

      <section aria-labelledby="student-record-form-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="student-record-form-heading" className="text-lg font-semibold">
            {editingStudent ? `Edit student record (${editingStudent.student_identifier})` : "Link Auth profile to student record"}
          </h2>
          {editingStudent ? (
            <button
              type="button"
              onClick={() => setEditingStudentId(null)}
              className="text-sm text-blue-700 underline"
            >
              Cancel edit
            </button>
          ) : null}
        </div>
        {!editingStudent && unlinkedStudentProfiles.length === 0 ? (
          <p className="text-sm text-slate-600">
            All current student-role profiles already have student records. Create new Auth users in Supabase Authentication first, then refresh this page to link them.
          </p>
        ) : (
          <form
            key={editingStudent?.id ?? "new"}
            onSubmit={onSaveStudent}
            className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {editingStudent ? (
              <input type="hidden" name="studentId" value={editingStudent.id} />
            ) : (
              <label className="block text-sm font-medium">
                Auth profile
                <select name="profileId" required className={FIELD}>
                  <option value="">Select…</option>
                  {unlinkedStudentProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name} ({p.email})
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block text-sm font-medium">
              Academic batch
              <select
                name="academicBatchId"
                required
                defaultValue={editingStudent?.academic_batch_id ?? ""}
                className={FIELD}
              >
                <option value="">Select…</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              KTU registration number (KNR)
              <input
                name="studentIdentifier"
                required
                defaultValue={editingStudent?.student_identifier ?? ""}
                placeholder="KNR..."
                className={`${FIELD} uppercase`}
              />
            </label>
            <label className="block text-sm font-medium">
              Category
              <select
                name="category"
                required
                defaultValue={editingStudent?.category ?? "regular"}
                className={FIELD}
              >
                <option value="regular">Regular</option>
                <option value="lateral">Lateral entry</option>
                <option value="pwd">PwD</option>
              </select>
            </label>
            <label className="block text-sm font-medium">
              Joining date
              <input
                name="joiningDate"
                type="date"
                defaultValue={editingStudent?.joining_date ?? ""}
                className={FIELD}
              />
            </label>
            <label className="block text-sm font-medium">
              Expected graduation date
              <input
                name="expectedGraduationDate"
                type="date"
                defaultValue={editingStudent?.expected_graduation_date ?? ""}
                className={FIELD}
              />
            </label>
            <div className="sm:col-span-2 lg:col-span-3">
              <button
                type="submit"
                disabled={pending || batches.length === 0}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {pending ? "Saving…" : editingStudent ? "Update student record" : "Create student record"}
              </button>
            </div>
          </form>
        )}
      </section>

      <section aria-labelledby="accounts-table-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="accounts-table-heading" className="text-lg font-semibold">
            Accounts ({visibleProfiles.length})
          </h2>
          <input
            aria-label="Search accounts"
            placeholder="Search name, email, role, or register number"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full max-w-sm rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm"
          />
        </div>
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="stack w-full md:min-w-[760px] divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3">Name</th>
                <th scope="col" className="px-4 py-3">Email</th>
                <th scope="col" className="px-4 py-3">Role</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Student record</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleProfiles.map((p) => {
                const isSelf = p.id === selfProfileId;
                const student = studentByProfileId.get(p.id);
                return (
                  <tr key={p.id}>
                    <td data-label="Name" className="px-4 py-3 font-medium text-slate-900">
                      {p.full_name}
                      {isSelf ? <span className="ml-1 text-xs text-slate-500">(you)</span> : null}
                    </td>
                    <td data-label="Email" className="px-4 py-3 text-slate-700">{p.email}</td>
                    <td data-label="Role" className="px-4 py-3">
                      <select
                        aria-label={`Role for ${p.full_name}`}
                        value={p.role}
                        disabled={pending || isSelf}
                        onChange={(e) => onRoleChange(p.id, e.target.value as AppRole)}
                        className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm disabled:opacity-60"
                      >
                        <option value="student">student</option>
                        <option value="sfa">sfa</option>
                        <option value="administrator">administrator</option>
                      </select>
                    </td>
                    <td data-label="Status" className="px-4 py-3">
                      <button
                        type="button"
                        disabled={pending || (isSelf && p.is_active)}
                        onClick={() => onToggleActive(p.id, !p.is_active)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset disabled:opacity-60 ${
                          p.is_active
                            ? "bg-green-50 text-green-800 ring-green-200 hover:bg-green-100"
                            : "bg-slate-100 text-slate-700 ring-slate-200 hover:bg-slate-200"
                        }`}
                      >
                        {p.is_active ? "Active" : "Inactive"}
                      </button>
                      {!isSelf && p.role !== "administrator" && (
                        <button type="button" disabled={pending} onClick={() => onDelete(p.id, p.email)} className="ml-3 text-xs font-medium text-red-700 underline disabled:opacity-60">
                          Delete
                        </button>
                      )}
                    </td>
                    <td data-label="Student record" className="px-4 py-3">
                      {student ? (
                        <button
                          type="button"
                          onClick={() => setEditingStudentId(student.id)}
                          className="font-mono text-xs text-blue-700 underline"
                        >
                          {student.student_identifier} (edit)
                        </button>
                      ) : p.role === "student" ? (
                        <span className="text-xs font-medium text-amber-800">Unregistered</span>
                      ) : (
                        <span className="text-xs text-slate-500">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
