"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../lib/supabase/server";

export type Decision = "approved" | "needs_fix" | "rejected";

// The database function checks the role, the SFA assignment and the points limit.
export async function decideSubmission(id: string, status: Decision, reason: string, points: number | null) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("review_submission", {
    p_submission_id: id,
    p_status: status,
    p_reason: reason.trim() || null,
    p_points: points,
  });
  if (error) {
    console.error("decideSubmission", error.code, error.message);
    return { ok: false, message: error.code === "P0001" ? error.message : "Could not save. Please try again." };
  }
  revalidatePath("/sfa");
  return { ok: true, message: "Saved." };
}
