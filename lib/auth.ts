import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "./supabase/server";

export type AppRole = "student" | "sfa" | "administrator";

export async function getProfile() {
  // Wait for a real request before reading the session.
  await connection();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data } = await supabase
    .from("profiles")
    .select("full_name, role, is_active")
    .eq("id", auth.user.id)
    .single();
  return data?.is_active ? (data as { full_name: string; role: AppRole }) : null;
}

export async function requireRole(role: AppRole) {
  const profile = await getProfile();
  if (profile?.role !== role) redirect("/");
}