import { Suspense } from "react";
import { AdminSetupForms, type BatchItem, type DepartmentItem } from "../../../components/AdminSetupForms";
import { PageHeader } from "../../../components/ui/PageHeader";
import { requireRole } from "../../../lib/auth";
import { createClient } from "../../../lib/supabase/server";

async function SetupContent() {
  await requireRole("administrator");
  const supabase = await createClient();

  const [departmentsRes, batchesRes] = await Promise.all([
    supabase.from("departments").select("id, name, code, is_active").order("code"),
    supabase
      .from("academic_batches")
      .select("id, department_id, batch_year, start_year, expected_graduation_year, is_active")
      .order("batch_year", { ascending: false }),
  ]);

  if (departmentsRes.error || batchesRes.error) {
    return (
      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        Departments and batches could not be loaded. Please try again.
      </p>
    );
  }

  return (
    <AdminSetupForms
      departments={(departmentsRes.data ?? []) as DepartmentItem[]}
      batches={(batchesRes.data ?? []) as BatchItem[]}
    />
  );
}

export default function AdminSetupPage() {
  return (
    <>
      <PageHeader
        title="Departments & batches"
        subtitle="Create and manage departments and academic batches across the college."
      />
      <Suspense fallback={<p className="text-sm text-slate-600">Loading setup…</p>}>
        <SetupContent />
      </Suspense>
    </>
  );
}
