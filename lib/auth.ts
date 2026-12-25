import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "./supabase/server";

export type AppRole = "student" | "sfa" | "administrator";

export const getProfile = cache(async () => {
  // Wait for a real request before reading the session.
  await connection();
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError) {
    console.error("getProfile auth", authError.code, authError.message);
    return null;
  }
  if (!auth?.claims) return null;
  const { data, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, role, is_active")
    .eq("id", auth.claims.sub)
    .single();
  if (profileError) {
    console.error("getProfile query", profileError.code, profileError.message);
    return null;
  }
  if (!data?.is_active) {
    console.error("getProfile inactive or missing", {
      hasData: Boolean(data),
      role: data?.role ?? null,
      isActive: data?.is_active ?? null,
    });
    return null;
  }
  return data as { full_name: string; role: AppRole };
});

export async function requireRole(role: AppRole) {
  const profile = await getProfile();
  if (profile?.role !== role) redirect("/");
}