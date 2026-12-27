import { Suspense } from "react";
import {
  AdminAccountsManager,
  type BatchOption,
  type ManagedProfile,
  type ManagedStudent,
} from "../../../components/AdminAccountsManager";
import { PageHeader } from "../../../components/ui/PageHeader";
import { requireRole } from "../../../lib/auth";
import { createClient } from "../../../lib/supabase/server";

async function AccountsContent() {
  await requireRole("administrator");
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();

  const [profilesRes, studentsRes, batchesRes, departmentsRes] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, role, is_active").order("full_name"),
    supabase
      .from("students")
      .select("id, profile_id, academic_batch_id, student_identifier, category, joining_date, expected_graduation_date"),
    supabase.from("academic_batches").select("id, department_id, batch_year").order("batch_year", { ascending: false }),
    supabase.from("departments").select("id, code"),
  ]);

  if (profilesRes.error || studentsRes.error || batchesRes.error || departmentsRes.error || !auth.user) {
    return (
      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        Accounts could not be loaded. Please try again.
      </p>
    );
  }

  const deptById = new Map((departmentsRes.data ?? []).map((d) => [d.id, d.code]));
  const batches: BatchOption[] = (batchesRes.data ?? []).map((b) => ({
    id: b.id,
    label: `${deptById.get(b.department_id) ?? "Dept"} ${b.batch_year}`,
  }));

  return (
    <AdminAccountsManager
      selfProfileId={auth.user.id}
      profiles={(profilesRes.data ?? []) as ManagedProfile[]}
      students={(studentsRes.data ?? []) as ManagedStudent[]}
      batches={batches}
    />
  );
}

export default function AdminAccountsPage() {
  return (
    <>
      <PageHeader
        title="Students & accounts"
        subtitle="Manage account roles, active status, and student records."
      />
      <Suspense fallback={<p className="text-sm text-slate-600">Loading accounts…</p>}>
        <AccountsContent />
      </Suspense>
    </>
  );
}
