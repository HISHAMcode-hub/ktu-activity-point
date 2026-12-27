import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";

// POST only, so another website cannot sign someone out with a plain link.
// Use it from a form:  <form action="/auth/signout" method="post"><button>Sign out</button></form>
export async function POST(request: Request) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/login", request.url), { status: 303 });
}
