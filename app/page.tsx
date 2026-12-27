import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "../components/SignOutButton";
import { getProfile } from "../lib/auth";
import { createClient } from "../lib/supabase/server";

async function Home() {
  const profile = await getProfile();
  if (profile?.role === "student") {
    // Row Level Security shows a student only their own record.
    const supabase = await createClient();
    const { data, error } = await supabase.from("students").select("id").maybeSingle();
    redirect(!error && !data ? "/onboarding" : "/student");
  }
  if (profile?.role === "sfa") redirect("/sfa");
  if (profile?.role === "administrator") redirect("/admin");
  return (
    <>
      <p className="mb-4">This account has no screens yet. Ask your administrator to check its role and that it is active.</p>
      <SignOutButton />
    </>
  );
}

export default function Page() {
  return (
    <main className="mx-auto max-w-md p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <Home />
      </Suspense>
    </main>
  );
}
