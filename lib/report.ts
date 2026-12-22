import { createClient } from "./supabase/server";

export type StudentRow = {
  id: string;
  name: string;
  identifier: string;
  category: string;
  groups: { counted: number; required: number }[];
  total: number;
  requiredTotal: number;
  complete: boolean;
};

const CATEGORY: Record<string, string> = { regular: "Regular", lateral: "Lateral entry", pwd: "PwD" };

// Row Level Security limits the rows: a student gets one, an SFA gets assigned students.
export async function getProgress(): Promise<StudentRow[]> {
  const supabase = await createClient();
  const [students, points, groups] = await Promise.all([
    supabase.from("students").select("id, student_identifier, category, profiles(full_name)").order("student_identifier"),
    supabase.from("student_group_points").select("student_id, activity_group_id, minimum_points, counted_points"),
    supabase.from("activity_groups").select("id").order("display_order"),
  ]);
  const error = students.error ?? points.error ?? groups.error;
  if (error) throw new Error(error.message);

  return students.data!.map((s) => {
    const own = groups.data!.map((g) => {
      const p = points.data!.find((x) => x.student_id === s.id && x.activity_group_id === g.id);
      return { counted: Number(p?.counted_points ?? 0), required: Number(p?.minimum_points ?? 0) };
    });
    return {
      id: s.id,
      name: (s.profiles as unknown as { full_name: string } | null)?.full_name ?? s.student_identifier,
      identifier: s.student_identifier,
      category: CATEGORY[s.category] ?? s.category,
      groups: own,
      total: own.reduce((a, g) => a + g.counted, 0),
      requiredTotal: own.reduce((a, g) => a + g.required, 0),
      complete: own.every((g) => g.required > 0 && g.counted >= g.required),
    };
  });
}
