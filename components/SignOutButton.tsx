"use client";

import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  async function signOut() {
    await createClient().auth.signOut();
    router.push("/login");
  }
  return (
    <button type="button" onClick={signOut} className="whitespace-nowrap rounded-md px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-100 md:mt-4">
      Sign out
    </button>
  );
}
