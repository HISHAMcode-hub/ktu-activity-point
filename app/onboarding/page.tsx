import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "../../components/SignOutButton";
import { getProfile } from "../../lib/auth";
import { createClient } from "../../lib/supabase/server";
import { OnboardingForm } from "./OnboardingForm";

async function Onboarding() {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "student") redirect("/");
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims.sub ?? "";
  const [student, request, batches] = await Promise.all([
    supabase.from("students").select("id").eq("profile_id", uid).maybeSingle(),
    supabase.from("faculty_requests").select("status").eq("profile_id", uid).maybeSingle(),
    supabase.from("academic_batches").select("id, batch_year, departments(name)").eq("is_active", true).order("batch_year", { ascending: false }),
  ]);
  if (student.error || request.error || batches.error) {
    const failed = student.error ?? request.error ?? batches.error;
    console.error("onboarding load", failed?.code, failed?.message);
    return <p role="alert">Registration could not be loaded. Please try again.</p>;
  }
  if (student.data) redirect("/student");
  if (request.data?.status === "pending") {
    return <p>Your faculty advisor request is waiting for the administrator’s approval.</p>;
  }
  const options = batches.data.map((b) => ({
    id: b.id as string,
    label: `${(b.departments as unknown as { name: string } | null)?.name ?? "Department"} - ${b.batch_year}`,
  }));
  if (options.length === 0) return <p>No batches have been created yet. Ask your administrator.</p>;
  return (
    <>
      {request.data?.status === "rejected" && <p className="mb-4 text-red-700">Your earlier request was not approved.</p>}
      <OnboardingForm batches={options} />
    </>
  );
}

export default function OnboardingPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 sm:p-8">
      <h1 className="text-2xl font-semibold">Complete your registration</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <Onboarding />
      </Suspense>
      <SignOutLink />
    </main>
  );
}

function SignOutLink() {
  return <div className="inline-block rounded-md bg-slate-900 text-white"><SignOutButton /></div>;
}
