"use server";

import { revalidatePath } from "next/cache";
import { isReviewDecision, isUuid, isValidReviewPoints, type ReviewDecision } from "../../lib/action-validation";
import { createClient } from "../../lib/supabase/server";

export type Decision = ReviewDecision;

// The database function checks the role, the SFA assignment and the points limit.
export async function decideSubmission(id: string, status: Decision, reason: string, points: number | null) {
  if (!isUuid(id)) {
    return { ok: false, message: "Invalid submission." };
  }
  if (!isReviewDecision(status)) {
    return { ok: false, message: "Invalid review decision." };
  }
  if (!isValidReviewPoints(status, points)) {
    return { ok: false, message: "Enter a valid non-negative point value." };
  }
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Please sign in again." };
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
  revalidatePath("/sfa/approved");
  revalidatePath("/sfa/reports");
  revalidatePath("/student");
  revalidatePath("/student/submissions");
  return { ok: true, message: "Saved." };
}
