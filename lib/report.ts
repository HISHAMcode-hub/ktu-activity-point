import { createClient } from "./supabase/server";

export type StudentRow = {
  id: string;
  name: string;
  identifier: string;
  category: string;
  groups: { counted: number | null; required: number }[];
  total: number | null;
  requiredTotal: number;
  complete: boolean;
};

const CATEGORY: Record<string, string> = { regular: "Regular", lateral: "Lateral entry", pwd: "PwD" };

export type ProgressStudent = {
  id: string;
  student_identifier: string;
  category: string;
  profiles: { full_name: string } | null;
};
export type ProgressGroup = { id: string };
export type ProgressPoint = {
  student_id: string;
  activity_group_id: string;
  minimum_points: number | string;
  counted_points: number | string | null;
};
export type StudentStatement = {
  progress: StudentRow;
  activities: {
    id: string;
    activityName: string;
    activityDate: string;
    status: string;
    awardedPoints: number | null;
    activityCode: string;
    activityHead: string;
  }[];
};

export function assembleProgress(
  students: ProgressStudent[],
  groups: ProgressGroup[],
  points: ProgressPoint[],
): StudentRow[] {
  return students.map((s) => {
    const own = groups.map((g) => {
      const p = points.find((x) => x.student_id === s.id && x.activity_group_id === g.id);
      return {
        counted: p?.counted_points == null ? null : Number(p.counted_points),
        required: Number(p?.minimum_points ?? 0),
      };
    });
    return {
      id: s.id,
      name: s.profiles?.full_name ?? s.student_identifier,
      identifier: s.student_identifier,
      category: CATEGORY[s.category] ?? s.category,
      groups: own,
      total: own.length > 0 && own.every((g) => g.counted !== null)
        ? own.reduce((a, g) => a + (g.counted ?? 0), 0)
        : null,
      requiredTotal: own.reduce((a, g) => a + g.required, 0),
      complete: own.length > 0
        && own.every((g) => g.counted !== null && g.required > 0 && g.counted >= g.required),
    };
  });
}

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

  return assembleProgress(
    students.data!.map((s) => ({
      ...s,
      profiles: s.profiles as unknown as { full_name: string } | null,
    })),
    groups.data!,
    points.data!,
  );
}

/** Current student's summary and activity ledger, constrained by session RLS. */
export async function getMyStatement(): Promise<StudentStatement | null> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data: student, error: studentError } = await supabase
    .from("students")
    .select("id, student_identifier, category, profiles(full_name)")
    .eq("profile_id", auth.user.id)
    .maybeSingle();
  if (studentError) throw new Error(studentError.message);
  if (!student) return null;

  const [points, groups, submissions] = await Promise.all([
    supabase.from("student_group_points")
      .select("student_id, activity_group_id, minimum_points, counted_points")
      .eq("student_id", student.id),
    supabase.from("activity_groups").select("id").order("display_order"),
    supabase.from("submissions")
      .select("id, activity_name, activity_date, status, awarded_points, activity_heads(code, name)")
      .eq("student_id", student.id)
      .order("activity_date", { ascending: false }),
  ]);
  const error = points.error ?? groups.error ?? submissions.error;
  if (error) throw new Error(error.message);

  const profile = student.profiles as unknown as { full_name: string } | null;
  const [progress] = assembleProgress([{
    id: student.id,
    student_identifier: student.student_identifier,
    category: student.category,
    profiles: profile,
  }], groups.data!, points.data!);

  return {
    progress,
    activities: (submissions.data ?? []).map((row) => {
      const head = row.activity_heads as unknown as { code: string; name: string };
      return {
        id: row.id,
        activityName: row.activity_name,
        activityDate: row.activity_date,
        status: row.status,
        awardedPoints: row.awarded_points == null ? null : Number(row.awarded_points),
        activityCode: head.code,
        activityHead: head.name,
      };
    }),
  };
}

/** Students below a confirmed minimum; unknown caps are never called deficient. */
export async function getChaseReport(): Promise<StudentRow[]> {
  return selectChaseRows(await getProgress());
}

export function selectChaseRows(rows: StudentRow[]): StudentRow[] {
  return rows.filter((row) => row.groups.some(
    (group) => group.counted !== null && group.counted < group.required,
  ));
}

/** Pending review counts visible to the current SFA/admin under RLS. */
export async function getPendingReviewCounts(): Promise<{ studentId: string; count: number }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("submissions")
    .select("student_id")
    .eq("status", "submitted");
  if (error) throw new Error(error.message);
  const counts = new Map<string, number>();
  for (const row of data ?? []) counts.set(row.student_id, (counts.get(row.student_id) ?? 0) + 1);
  return [...counts].map(([studentId, count]) => ({ studentId, count }));
}
