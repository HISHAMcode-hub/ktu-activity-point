// scripts/check-supabase.mjs
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error("Missing settings in .env.local");
  process.exit(1);
}

// Step 1: the library accepts the settings
const supabase = createClient(url, key);
console.log("Client created");

// Step 2: a real request proves the URL and key work
try {
  const response = await fetch(url + "/auth/v1/settings", {
    headers: { apikey: key },
  });

  if (!response.ok) {
    console.error("Server answered with status " + response.status);
    process.exit(1);
  }

  console.log("Connected to Supabase");
} catch (err) {
  console.error("Could not reach the server: " + err.message);
  process.exit(1);
}