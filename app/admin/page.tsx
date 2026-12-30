import { Suspense } from "react";
import { AdminAssignmentsTable, type AdminStudentTableRow } from "../../components/AdminAssignmentsTable";
import type { SfaOption } from "../../components/AdminSfaAssignmentControl";
import { EmptyState } from "../../components/ui/EmptyState";
import { PageHeader } from "../../components/ui/PageHeader";
import { Skeleton } from "../../components/ui/Skeleton";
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
  const assignmentsByStudentId = new Map<string, string[]>();
  for (const assignment of assignments) {
    const list = assignmentsByStudentId.get(assignment.student_id) ?? [];
    if (!list.includes(assignment.sfa_profile_id)) {
      list.push(assignment.sfa_profile_id);
    }
    assignmentsByStudentId.set(assignment.student_id, list);
  }

  const activeSfas: SfaOption[] = profiles
    .filter((p) => p.role === "sfa" && p.is_active)
    .sort((a, b) => a.full_name.localeCompare(b.full_name))
    .map((p) => ({ id: p.id, fullName: p.full_name, email: p.email }));

  const activeSfaIds = new Set(activeSfas.map((s) => s.id));

  const tableRows: AdminStudentTableRow[] = students.map((student) => {
    const profile = profileById.get(student.profile_id) ?? null;
    const batch = batchById.get(student.academic_batch_id) ?? null;
    const department = batch ? departmentById.get(batch.department_id) ?? null : null;
    const assignedSfaIds = assignmentsByStudentId.get(student.id) ?? [];
    const assignedSfas = assignedSfaIds
      .map((sfaId) => ({
        id: sfaId,
        name: profileById.get(sfaId)?.full_name ?? "Unknown SFA",
        isActive: activeSfaIds.has(sfaId),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    const hasActiveSfa = assignedSfas.some((s) => s.isActive);

    return {
      id: student.id,
      name: profile?.full_name ?? "Unknown student",
      email: profile?.email ?? "—",
      identifier: student.student_identifier,
      batchLabel: batch ? (department ? `${department.code} ${batch.batch_year}` : String(batch.batch_year)) : "—",
      categoryLabel: CATEGORY_LABELS[student.category],
      isActive: profile?.is_active ?? false,
      assignedSfas,
      hasActiveSfa,
    };
  });

  const totalStudents = studentsRes.count ?? students.length;
  const studentsWithoutActiveSfa = tableRows.filter((row) => !row.hasActiveSfa).length;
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
          <AdminAssignmentsTable rows={tableRows} activeSfas={activeSfas} />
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
      <Suspense fallback={<Skeleton />}>
        <AdminOverview />
      </Suspense>
    </>
  );
}
