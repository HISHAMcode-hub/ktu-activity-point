"use client";

import { useSearchParams } from "next/navigation";
import { COLLEGE_EMAIL_DOMAIN } from "../lib/college";

// Shows a fixed message when the callback sends the user back with ?error=denied.
// It never prints text taken from the URL, so a crafted link cannot show
// misleading words on this page.
export function LoginNotice() {
  const params = useSearchParams();
  if (params.get("error") !== "denied") return null;
  return (
    <p role="alert" className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-inset ring-red-200">
      We could not sign you in. Use your college Google account (@{COLLEGE_EMAIL_DOMAIN}). If it keeps failing, ask your administrator.
    </p>
  );
}
