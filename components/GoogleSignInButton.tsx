"use client";

import { useState } from "react";
import { COLLEGE_EMAIL_DOMAIN } from "../lib/college";
import { createClient } from "../lib/supabase/client";

export function GoogleSignInButton({ next = "/" }: { next?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signIn() {
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { error: startError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        // After Google, the browser comes back here. This URL must be in
        // Supabase, Authentication, URL Configuration, Redirect URLs.
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        // hd only hints which accounts to show. The database enforces the domain.
        queryParams: { hd: COLLEGE_EMAIL_DOMAIN, prompt: "select_account" },
      },
    });
    if (startError) {
      setError("Could not start Google sign-in. Please try again.");
      setBusy(false);
    }
    // On success the browser is already leaving for Google, so stay busy.
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={signIn}
        disabled={busy}
        className="w-full rounded-md border border-slate-300 bg-white px-4 py-2.5 font-medium hover:bg-slate-50 disabled:opacity-50"
      >
        {busy ? "Opening Google..." : "Continue with Google"}
      </button>
      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <p className="text-xs text-slate-500">Use your college account (@{COLLEGE_EMAIL_DOMAIN}). Other Google accounts are not accepted.</p>
    </div>
  );
}
