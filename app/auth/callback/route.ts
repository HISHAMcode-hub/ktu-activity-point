import { NextResponse } from "next/server";
import { safeNext } from "../../../lib/auth-redirect";
import { createClient } from "../../../lib/supabase/server";

// Google sends the browser here with a one-time code. We swap it for a session
// cookie, then send the person on. Any failure returns to the login page with
// a fixed message (the database refuses non-college accounts before this).
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (searchParams.get("error") || !code) {
    return NextResponse.redirect(`${origin}/login?error=denied`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(`${origin}/login?error=denied`);
  }

  // TODO(Dev A): send a brand-new student to the profile form, a pending one to
  // the waiting screen, and everyone else to their dashboard, based on their profile.
  return NextResponse.redirect(`${origin}${next}`);
}
