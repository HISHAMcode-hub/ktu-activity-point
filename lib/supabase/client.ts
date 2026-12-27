import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

// For client components (buttons, forms). Cookies keep the session.
export function createClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key);
}
