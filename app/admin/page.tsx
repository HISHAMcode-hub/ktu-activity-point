import { Suspense } from "react";
import { AdminSfaAssignmentControl, type SfaOption } from "../../components/AdminSfaAssignmentControl";
import { EmptyState } from "../../components/ui/EmptyState";
import { PageHeader } from "../../components/ui/PageHeader";
import { requireRole, type AppRole } from "../../lib/auth";
import { createClient } from "../../lib/supabase/server";

type StudentRow = {
  id: string;
  profile_id: string;
  academic_batch_id: string;
  student_identifier: string;
  category: "regular" | "lateral" | "pwd";
};

type ProfileRow = {
  id: string;
  full_name: string;
  email: string;
  role: AppRole;
  is_active: boolean;
};

type BatchRow = {
  id: string;
  department_id: string;
  batch_year: number;
};

type DepartmentRow = {
  id: string;
  name: string;
  code: string;
};

type AssignmentRow = {
  student_id: string;
  sfa_profile_id: string;
};

const CATEGORY_LABELS: Record<StudentRow["category"], string> = {
  regular: "Regular",
  lateral: "Lateral entry",
  pwd: "PwD",
};

function StatCard({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
      {note ? <p className="mt-0.5 text-xs text-slate-500">{note}</p> : null}
    </div>
  );
}

async function AdminOverview() {
  await requireRole("administrator");
  const supabase = await createClient();

  const [
    studentsRes,
    profilesRes,
    batchesRes,
    departmentsRes,
    assignmentsRes,
    totalSubmissionsRes,
    pendingSubmissionsRes,
    approvedSubmissionsRes,
  ] = await Promise.all([
    supabase
      .from("students")
      .select("id, profile_id, academic_batch_id, student_identifier, category", { count: "exact" })
      .order("student_identifier"),
    supabase.from("profiles").select("id, full_name, email, role, is_active"),
    supabase.from("academic_batches").select("id, department_id, batch_year"),
    supabase.from("departments").select("id, name, code"),
    supabase.from("sfa_assignments").select("student_id, sfa_profile_id").is("ended_at", null),
    supabase.from("submissions").select("id", { count: "exact", head: true }),
    supabase.from("submissions").select("id", { count: "exact", head: true }).eq("status", "submitted"),
    supabase.from("submissions").select("id", { count: "exact", head: true }).eq("status", "approved"),
  ]);

  const queryError =
    studentsRes.error ||
    profilesRes.error ||
    batchesRes.error ||
    departmentsRes.error ||
    assignmentsRes.error ||
    totalSubmissionsRes.error ||
    pendingSubmissionsRes.error ||
    approvedSubmissionsRes.error;

  if (queryError) {
    return (
      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        Dashboard data could not be loaded. Please try again.
      </p>
    );
  }

  const students = (studentsRes.data ?? []) as StudentRow[];
  const profiles = (profilesRes.data ?? []) as ProfileRow[];
  const batches = (batchesRes.data ?? []) as BatchRow[];
  const departments = (departmentsRes.data ?? []) as DepartmentRow[];
  const assignments = (assignmentsRes.data ?? []) as AssignmentRow[];

  const profileById = new Map(profiles.map((p) => [p.id, p]));
  const batchById = new Map(batches.map((b) => [b.id, b]));
  const departmentById = new Map(departments.map((d) => [d.id, d]));
  const assignmentByStudentId = new Map(assignments.map((a) => [a.student_id, a.sfa_profile_id]));

  const activeSfas: SfaOption[] = profiles
    .filter((p) => p.role === "sfa" && p.is_active)
    .sort((a, b) => a.full_name.localeCompare(b.full_name))
    .map((p) => ({ id: p.id, fullName: p.full_name, email: p.email }));

  const activeSfaIds = new Set(activeSfas.map((s) => s.id));

  const tableRows = students.map((student) => {
    const profile = profileById.get(student.profile_id) ?? null;
    const batch = batchById.get(student.academic_batch_id) ?? null;
    const department = batch ? departmentById.get(batch.department_id) ?? null : null;
    const assignedSfaId = assignmentByStudentId.get(student.id) ?? null;
    const assignedSfaProfile = assignedSfaId ? profileById.get(assignedSfaId) ?? null : null;
    const hasActiveSfa = assignedSfaId !== null && activeSfaIds.has(assignedSfaId);

    return {
      id: student.id,
      name: profile?.full_name ?? "Unknown student",
      email: profile?.email ?? "—",
      identifier: student.student_identifier,
      batchLabel: batch ? (department ? `${department.code} ${batch.batch_year}` : String(batch.batch_year)) : "—",
      categoryLabel: CATEGORY_LABELS[student.category],
      isActive: profile?.is_active ?? false,
      assignedSfaName: assignedSfaProfile?.full_name ?? null,
      assignedSfaIsActive: hasActiveSfa,
      activeSfaId: hasActiveSfa ? assignedSfaId : null,
    };
  });

  const totalStudents = studentsRes.count ?? students.length;
  const studentsWithoutActiveSfa = tableRows.filter((row) => !row.assignedSfaIsActive).length;
  const totalSubmissions = totalSubmissionsRes.count ?? 0;
  const pendingSubmissions = pendingSubmissionsRes.count ?? 0;
  const approvedSubmissions = approvedSubmissionsRes.count ?? 0;
  const studentsTruncated = studentsRes.count !== null && studentsRes.count > students.length;

  return (
    <>
      {studentsTruncated ? (
        <p role="alert" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Showing {students.length} of {totalStudents} students. Add pagination before relying on the unassigned count.
        </p>
      ) : null}

      <section aria-label="Overview counts" className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Total students" value={totalStudents} />
        <StatCard label="Active SFAs" value={activeSfas.length} />
        <StatCard label="Without active SFA" value={studentsWithoutActiveSfa} />
        <StatCard label="Total submissions" value={totalSubmissions} />
        <StatCard label="Pending submissions" value={pendingSubmissions} note="Awaiting review" />
        <StatCard label="Approved submissions" value={approvedSubmissions} />
      </section>

      <section aria-labelledby="assignments-heading">
        <h2 id="assignments-heading" className="mb-3 text-lg font-semibold">
          Students and SFA assignments
        </h2>
        {tableRows.length === 0 ? (
          <EmptyState message="No student records exist yet." />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="stack w-full md:min-w-[960px] divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-600">
                <tr>
                  <th scope="col" className="px-4 py-3">Student</th>
                  <th scope="col" className="px-4 py-3">Email</th>
                  <th scope="col" className="px-4 py-3">Identifier</th>
                  <th scope="col" className="px-4 py-3">Batch</th>
                  <th scope="col" className="px-4 py-3">Category</th>
                  <th scope="col" className="px-4 py-3">Assigned SFA</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3">Assign / reassign</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tableRows.map((row) => (
                  <tr key={row.id} className="align-top">
                    <td data-label="Student" className="px-4 py-3 font-medium text-slate-900">{row.name}</td>
                    <td data-label="Email" className="px-4 py-3 text-slate-700">{row.email}</td>
                    <td data-label="Identifier" className="px-4 py-3 font-mono text-xs text-slate-700">{row.identifier}</td>
                    <td data-label="Batch" className="px-4 py-3 text-slate-700">{row.batchLabel}</td>
                    <td data-label="Category" className="px-4 py-3 text-slate-700">{row.categoryLabel}</td>
                    <td data-label="Assigned SFA" className="px-4 py-3">
                      {row.assignedSfaName ? (
                        row.assignedSfaIsActive ? (
                          <span className="text-slate-900">{row.assignedSfaName}</span>
                        ) : (
                          <span className="text-amber-800">{row.assignedSfaName} (inactive)</span>
                        )
                      ) : (
                        <span className="text-amber-800">Unassigned</span>
                      )}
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
                    <td data-label="Assign / reassign" className="px-4 py-3">
                      <AdminSfaAssignmentControl
                        studentId={row.id}
                        studentName={row.name}
                        currentActiveSfaId={row.activeSfaId}
                        sfas={activeSfas}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

export default function AdminDashboard() {
  return (
    <>
      <PageHeader
        title="Administrator overview"
        subtitle="System counts and student-to-SFA assignments."
      />
      <Suspense fallback={<p className="text-sm text-slate-600">Loading dashboard…</p>}>
        <AdminOverview />
      </Suspense>
    </>
  );
}
