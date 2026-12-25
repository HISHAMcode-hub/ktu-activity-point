"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "../../lib/action-validation";
import { createClient } from "../../lib/supabase/server";

/** Backend contract for an admin assignment screen; database RPC is authoritative. */
export async function assignStudentSfa(studentId: string, sfaProfileId: string) {
  if (!isUuid(studentId) || !isUuid(sfaProfileId)) {
    return { ok: false, message: "Choose a valid student and SFA." };
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase.rpc("assign_student_sfa", {
    p_student_id: studentId,
    p_sfa_profile_id: sfaProfileId,
  });
  if (error) {
    console.error("assignStudentSfa", error.code, error.message);
    return { ok: false, message: error.code === "P0001" ? error.message : "Could not assign the SFA." };
  }

  revalidatePath("/admin");
  revalidatePath("/sfa");
  return { ok: true, message: "SFA assignment saved." };
}
