import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "../components/SignOutButton";
import { getProfile } from "../lib/auth";

async function Home() {
  const profile = await getProfile();
  if (profile?.role === "student") redirect("/student");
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
