"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "../../../lib/action-validation";
import { parseDriveLink } from "../../../lib/drive-link";
import { createClient } from "../../../lib/supabase/server";

export type SubmitResult = { ok: boolean; message: string };

export async function submitActivity(form: FormData): Promise<SubmitResult> {
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const fail = (message: string) => ({ ok: false, message });
  const required = ["head", "eventName", "organizer", "activityDate", "description"];
  if (required.some((k) => !get(k))) return fail("Fill in every field except certificate ID.");
  const link = parseDriveLink(get("driveLink"));
  if (!link.ok) return fail(link.message);

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("Please sign in again.");
  const { data: student } = await supabase.from("students").select("id").eq("profile_id", auth.user.id).maybeSingle();
  if (!student) return fail("Your student record is not set up yet. Ask your administrator.");

  const { error } = await supabase.from("submissions").insert({
    student_id: student.id,
    activity_head_id: get("head"),
    point_rule_option_id: get("option") || null,
    units: get("units") ? Number(get("units")) : null,
    activity_name: get("eventName"),
    organiser: get("organizer"),
    activity_date: get("activityDate"),
    certificate_id: get("certificateId") || null,
    description: get("description"),
    evidence_url: link.cleanUrl,
  });
  if (error) {
    console.error("submitActivity", error.code, error.message);
    if (error.code === "23505") return fail("This certificate has already been submitted.");
    if (error.code === "P0001") return fail(error.message);
    return fail("Could not save. Please try again.");
  }
  revalidatePath("/student");
  revalidatePath("/student/submissions");
  revalidatePath("/sfa");
  return { ok: true, message: "Submitted for verification. See it under My submissions." };
}

export async function updateSubmission(id: string, form: FormData): Promise<SubmitResult> {
  if (!isUuid(id)) return { ok: false, message: "Invalid submission." };
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const fail = (message: string) => ({ ok: false, message });
  const required = ["head", "eventName", "organizer", "activityDate", "description"];
  if (required.some((k) => !get(k))) return fail("Fill in every field except certificate ID.");
  const link = parseDriveLink(get("driveLink"));
  if (!link.ok) return fail(link.message);

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("Please sign in again.");

  const { data, error } = await supabase
    .from("submissions")
    .update({
      activity_head_id: get("head"),
      point_rule_option_id: get("option") || null,
      units: get("units") ? Number(get("units")) : null,
      activity_name: get("eventName"),
      organiser: get("organizer"),
      activity_date: get("activityDate"),
      certificate_id: get("certificateId") || null,
      description: get("description"),
      evidence_url: link.cleanUrl,
    })
    .eq("id", id)
    .in("status", ["submitted", "needs_fix"])
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("updateSubmission", error.code, error.message);
    if (error.code === "23505") return fail("This certificate has already been submitted.");
    if (error.code === "P0001") return fail(error.message);
    return fail("Could not update. Please try again.");
  }
  if (!data) return fail("Only your pending or needs-fix submissions can be edited.");

  revalidatePath("/student");
  revalidatePath("/student/submissions");
  revalidatePath("/sfa");
  return { ok: true, message: "Saved and submitted for verification." };
}

export async function withdrawSubmission(id: string): Promise<SubmitResult> {
  if (!isUuid(id)) {
    return { ok: false, message: "Invalid submission." };
  }
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Please sign in again." };
  // The database function checks ownership and status.
  const { error } = await supabase.rpc("withdraw_submission", { p_submission_id: id });
  if (error) {
    console.error("withdrawSubmission", error.code, error.message);
    return { ok: false, message: error.code === "P0001" ? error.message : "Could not withdraw. Please try again." };
  }
  revalidatePath("/student/submissions");
  revalidatePath("/student");
  revalidatePath("/sfa");
  return { ok: true, message: "Withdrawn." };
}
