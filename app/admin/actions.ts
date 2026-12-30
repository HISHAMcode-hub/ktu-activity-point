"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "../../lib/action-validation";
import type { AppRole } from "../../lib/auth";
import { createClient } from "../../lib/supabase/server";

export type AdminResult = { ok: boolean; message: string };
type StudentCategory = "regular" | "lateral" | "pwd";

const ROLES = new Set<AppRole>(["student", "sfa", "administrator"]);
const CATEGORIES = new Set<StudentCategory>(["regular", "lateral", "pwd"]);

function revalidateAdmin() {
  revalidatePath("/admin");
  revalidatePath("/admin/setup");
  revalidatePath("/admin/accounts");
  revalidatePath("/admin/rules");
  revalidatePath("/admin/faculty");
  revalidatePath("/sfa");
  revalidatePath("/sfa/reports");
  revalidatePath("/sfa/students");
  revalidatePath("/student");
  revalidatePath("/student/submit");
  revalidatePath("/student/statement");
}

function parseYear(raw: string, min = 1900, max = 2300): number | null {
  if (!/^\d{4}$/.test(raw)) return null;
  const value = Number(raw);
  return value >= min && value <= max ? value : null;
}

function isIsoDate(raw: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(raw);
}

/** Adds an active SFA to a student without removing other assigned SFAs. */
export async function assignStudentSfa(studentId: string, sfaProfileId: string): Promise<AdminResult> {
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

  revalidateAdmin();
  return { ok: true, message: "SFA added." };
}

/** Ends one active (student, SFA) assignment while preserving assignment history. */
export async function removeStudentSfa(studentId: string, sfaProfileId: string): Promise<AdminResult> {
  if (!isUuid(studentId) || !isUuid(sfaProfileId)) {
    return { ok: false, message: "Choose a valid student and SFA." };
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase.rpc("remove_student_sfa", {
    p_student_id: studentId,
    p_sfa_profile_id: sfaProfileId,
  });
  if (error) {
    console.error("removeStudentSfa", error.code, error.message);
    return { ok: false, message: error.code === "P0001" ? error.message : "Could not remove the SFA." };
  }

  revalidateAdmin();
  return { ok: true, message: "SFA removed." };
}

export async function createDepartment(form: FormData): Promise<AdminResult> {
  const name = String(form.get("name") ?? "").trim();
  const code = String(form.get("code") ?? "").trim().toUpperCase();
  if (!name || !code) return { ok: false, message: "Enter both department name and code." };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase.from("departments").insert({ name, code });
  if (error) {
    console.error("createDepartment", error.code, error.message);
    if (error.code === "23505") return { ok: false, message: "A department with that name or code already exists." };
    return { ok: false, message: "Could not create the department." };
  }

  revalidateAdmin();
  return { ok: true, message: "Department created." };
}

export async function toggleDepartmentActive(id: string, isActive: boolean): Promise<AdminResult> {
  if (!isUuid(id)) return { ok: false, message: "Invalid department." };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase
    .from("departments")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) {
    console.error("toggleDepartmentActive", error.code, error.message);
    return { ok: false, message: "Could not update the department." };
  }

  revalidateAdmin();
  return { ok: true, message: isActive ? "Department activated." : "Department deactivated." };
}

export async function createAcademicBatch(form: FormData): Promise<AdminResult> {
  const departmentId = String(form.get("departmentId") ?? "").trim();
  const batchYear = parseYear(String(form.get("batchYear") ?? "").trim(), 1900, 2200);
  const startYear = parseYear(String(form.get("startYear") ?? "").trim(), 1900, 2200);
  const gradRaw = String(form.get("expectedGraduationYear") ?? "").trim();
  const expectedGraduationYear = gradRaw ? parseYear(gradRaw, 1900, 2300) : null;

  if (!isUuid(departmentId)) return { ok: false, message: "Choose a valid department." };
  if (batchYear === null || startYear === null) return { ok: false, message: "Enter valid 4-digit years." };
  if (gradRaw && expectedGraduationYear === null) return { ok: false, message: "Enter a valid graduation year." };
  if (expectedGraduationYear !== null && expectedGraduationYear < startYear) {
    return { ok: false, message: "Graduation year must be on or after the start year." };
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase.from("academic_batches").insert({
    department_id: departmentId,
    batch_year: batchYear,
    start_year: startYear,
    expected_graduation_year: expectedGraduationYear,
  });
  if (error) {
    console.error("createAcademicBatch", error.code, error.message);
    if (error.code === "23505") return { ok: false, message: "That batch already exists for this department." };
    return { ok: false, message: "Could not create the batch." };
  }

  revalidateAdmin();
  return { ok: true, message: "Academic batch created." };
}

export async function toggleBatchActive(id: string, isActive: boolean): Promise<AdminResult> {
  if (!isUuid(id)) return { ok: false, message: "Invalid batch." };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase
    .from("academic_batches")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) {
    console.error("toggleBatchActive", error.code, error.message);
    return { ok: false, message: "Could not update the batch." };
  }

  revalidateAdmin();
  return { ok: true, message: isActive ? "Batch activated." : "Batch deactivated." };
}

export async function saveStudentRecord(form: FormData): Promise<AdminResult> {
  const studentId = String(form.get("studentId") ?? "").trim();
  const profileId = String(form.get("profileId") ?? "").trim();
  const academicBatchId = String(form.get("academicBatchId") ?? "").trim();
  const studentIdentifier = String(form.get("studentIdentifier") ?? "").trim().toUpperCase();
  const category = String(form.get("category") ?? "").trim() as StudentCategory;
  const joiningDate = String(form.get("joiningDate") ?? "").trim() || null;
  const expectedGraduationDate = String(form.get("expectedGraduationDate") ?? "").trim() || null;

  if (studentId && !isUuid(studentId)) return { ok: false, message: "Invalid student record." };
  if (!studentId && !isUuid(profileId)) return { ok: false, message: "Choose a valid Auth profile." };
  if (!isUuid(academicBatchId)) return { ok: false, message: "Choose a valid academic batch." };
  if (!studentIdentifier) return { ok: false, message: "Enter a student register number / identifier." };
  if (!CATEGORIES.has(category)) return { ok: false, message: "Choose a valid student category." };
  if (joiningDate && !isIsoDate(joiningDate)) return { ok: false, message: "Enter a valid joining date." };
  if (expectedGraduationDate && !isIsoDate(expectedGraduationDate)) {
    return { ok: false, message: "Enter a valid expected graduation date." };
  }
  if (joiningDate && expectedGraduationDate && expectedGraduationDate < joiningDate) {
    return { ok: false, message: "Expected graduation date must be on or after the joining date." };
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Please sign in again." };

  const payload = {
    academic_batch_id: academicBatchId,
    student_identifier: studentIdentifier,
    category,
    joining_date: joiningDate,
    expected_graduation_date: expectedGraduationDate,
    updated_at: new Date().toISOString(),
  };

  const { error } = studentId
    ? await supabase.from("students").update(payload).eq("id", studentId)
    : await supabase.from("students").insert({ ...payload, profile_id: profileId });

  if (error) {
    console.error("saveStudentRecord", error.code, error.message);
    if (error.code === "23505") {
      return { ok: false, message: "That register number or profile already has a student record." };
    }
    return { ok: false, message: "Could not save the student record." };
  }

  revalidateAdmin();
  return { ok: true, message: studentId ? "Student record updated." : "Student record created." };
}

export async function setProfileRole(profileId: string, role: AppRole): Promise<AdminResult> {
  if (!isUuid(profileId)) return { ok: false, message: "Invalid profile." };
  if (!ROLES.has(role)) return { ok: false, message: "Invalid role." };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Please sign in again." };
  if (profileId === auth.user.id) return { ok: false, message: "You cannot change your own role." };

  const { error } = await supabase
    .from("profiles")
    .update({ role, updated_at: new Date().toISOString() })
    .eq("id", profileId);
  if (error) {
    console.error("setProfileRole", error.code, error.message);
    return { ok: false, message: error.code === "P0001" ? error.message : "Could not update the role." };
  }

  revalidateAdmin();
  return { ok: true, message: "Role updated." };
}

export async function setProfileActive(profileId: string, isActive: boolean): Promise<AdminResult> {
  if (!isUuid(profileId)) return { ok: false, message: "Invalid profile." };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Please sign in again." };
  if (profileId === auth.user.id && !isActive) {
    return { ok: false, message: "You cannot deactivate your own account." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", profileId);
  if (error) {
    console.error("setProfileActive", error.code, error.message);
    return { ok: false, message: "Could not update account status." };
  }

  revalidateAdmin();
  return { ok: true, message: isActive ? "Account activated." : "Account deactivated." };
}

export async function updateActivityHead(
  id: string,
  isActive: boolean,
  maxPointsRaw: string,
): Promise<AdminResult> {
  if (!isUuid(id)) return { ok: false, message: "Invalid activity head." };
  const trimmed = maxPointsRaw.trim();
  const maxPoints = trimmed === "" ? null : Number(trimmed);
  if (maxPoints !== null && (!Number.isFinite(maxPoints) || maxPoints < 0)) {
    return { ok: false, message: "Enter a valid non-negative maximum or leave blank." };
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase
    .from("activity_heads")
    .update({
      is_active: isActive,
      max_points_per_student: maxPoints,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) {
    console.error("updateActivityHead", error.code, error.message);
    return { ok: false, message: "Could not update activity head." };
  }

  revalidateAdmin();
  return { ok: true, message: "Activity head updated." };
}

export async function updateGroupPointLimit(id: string, capPointsRaw: string): Promise<AdminResult> {
  if (!isUuid(id)) return { ok: false, message: "Invalid group limit." };
  const trimmed = capPointsRaw.trim();
  const capPoints = trimmed === "" ? null : Number(trimmed);
  if (capPoints !== null && (!Number.isFinite(capPoints) || capPoints < 0)) {
    return { ok: false, message: "Enter a valid non-negative cap or leave blank for unconfirmed." };
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase
    .from("group_point_limits")
    .update({
      cap_points: capPoints,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) {
    console.error("updateGroupPointLimit", error.code, error.message);
    if (error.code === "23514") {
      return { ok: false, message: "Cap points must be greater than or equal to the minimum points." };
    }
    return { ok: false, message: "Could not update group point limit." };
  }

  revalidateAdmin();
  return { ok: true, message: "Group cap updated." };
}
