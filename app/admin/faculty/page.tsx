import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "../../../components/ui/PageHeader";
import { createClient } from "../../../lib/supabase/server";

async function decide(form: FormData) {
  "use server";
  const supabase = await createClient();
  // The database function refuses anyone who is not an administrator.
  const { error } = await supabase.rpc("decide_faculty_request", {
    p_profile_id: String(form.get("id")),
    p_approve: form.get("decision") === "approve",
  });
  revalidatePath("/admin/faculty");
  if (error) redirect("/admin/faculty?failed=1");
  redirect("/admin/faculty");
}

async function Requests({ searchParams }: { searchParams: Promise<{ failed?: string }> }) {
  await connection();
  const { failed } = await searchParams;
  const supabase = await createClient();
  const { data, error } = await supabase.from("faculty_requests")
    .select("profile_id, staff_id, full_name, designation, phone, profiles!faculty_requests_profile_id_fkey(full_name, email), academic_batches(batch_year, departments(name))")
    .eq("status", "pending");
  if (error) return <p role="alert">Requests could not be loaded.</p>;
  return (
    <>
      {failed && <p role="alert" className="mb-3 text-red-700">That did not work. The batch may already have an advisor.</p>}
      {data.length === 0 && <p>No pending requests.</p>}
      <ul className="space-y-3">
        {data.map((r) => {
          const person = r.profiles as unknown as { full_name: string; email: string } | null;
          const batch = r.academic_batches as unknown as { batch_year: number; departments: { name: string } | null } | null;
          return (
            <li key={r.profile_id} className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="font-medium break-words">{r.full_name ?? person?.full_name} ({person?.email})</p>
              <p className="text-sm text-slate-600">{[r.designation, r.phone].filter(Boolean).join(" · ") || `Staff ID ${r.staff_id}`} · {batch?.departments?.name} {batch?.batch_year}</p>
              <form action={decide} className="mt-3 flex gap-2">
                <input type="hidden" name="id" value={r.profile_id} />
                <button name="decision" value="approve" className="rounded-md bg-[#102a56] px-4 py-2 text-white">Approve</button>
                <button name="decision" value="reject" className="rounded-md border border-slate-300 px-4 py-2">Reject</button>
              </form>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default function FacultyRequestsPage({ searchParams }: { searchParams: Promise<{ failed?: string }> }) {
  return (
    <>
      <PageHeader title="Faculty advisor requests" subtitle="Approve only people you know are faculty." />
      <Suspense fallback={<p>Loading…</p>}>
        <Requests searchParams={searchParams} />
      </Suspense>
    </>
  );
}
