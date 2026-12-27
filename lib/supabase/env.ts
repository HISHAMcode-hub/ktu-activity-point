// Reads the two public settings and fails with a clear message if one is missing.
// The anon key is meant to be public. Row Level Security protects the data.
// Never put the service-role key in any file that is bundled for the browser.
export function supabaseEnv(): { url: string; key: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local");
  }
  return { url, key };
}
