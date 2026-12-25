export type SubmissionRule = {
  optionPoints?: number | null;
  fixedPoints?: number | null;
  pointsPerUnit?: number | null;
  maxUnitsPerStudent?: number | null;
  units?: number | null;
  headCap?: number | null;
  previousApprovedUnits?: number | null;
  previousAwardedPoints?: number | null;
  headActive?: boolean;
};

/** Suggested approval maximum. The database review RPC is authoritative. */
export function submissionMaximum(rule: SubmissionRule): number | null {
  if (rule.headActive === false) return null;
  let points: number | null;
  if (rule.optionPoints != null) points = rule.optionPoints;
  else if (rule.fixedPoints != null) points = rule.fixedPoints;
  else if (rule.pointsPerUnit != null && rule.units != null) {
    const availableUnits = rule.maxUnitsPerStudent == null
      ? rule.units
      : Math.max(0, rule.maxUnitsPerStudent - (rule.previousApprovedUnits ?? 0));
    const units = Math.min(rule.units, availableUnits);
    points = rule.pointsPerUnit * units;
  } else return null;

  const availableHeadPoints = rule.headCap == null
    ? points
    : Math.max(0, rule.headCap - (rule.previousAwardedPoints ?? 0));
  return Math.min(points, availableHeadPoints);
}

export type GroupScoreInput = {
  approved: { head: string; points: number; active?: boolean }[];
  headCaps: Record<string, number | null>;
  buckets: { cap: number; heads: string[]; active?: boolean }[];
  groupCap: number | null;
};

/** Mirrors the database aggregation order: per head, shared buckets, group. */
export function groupScore(input: GroupScoreInput): {
  approvedPoints: number;
  countedPoints: number | null;
} {
  const perHead = new Map<string, number>();
  for (const row of input.approved) {
    if (row.active === false) continue;
    perHead.set(row.head, (perHead.get(row.head) ?? 0) + row.points);
  }

  for (const [head, points] of perHead) {
    const cap = input.headCaps[head];
    if (cap != null) perHead.set(head, Math.min(points, cap));
  }

  const bucketed = new Set<string>();
  let approvedPoints = 0;
  for (const bucket of input.buckets) {
    const heads = bucket.heads.filter((head) => !bucketed.has(head));
    heads.forEach((head) => bucketed.add(head));
    if (bucket.active === false) continue;
    const points = heads.reduce((sum, head) => sum + (perHead.get(head) ?? 0), 0);
    approvedPoints += Math.min(points, bucket.cap);
  }
  for (const [head, points] of perHead) {
    if (!bucketed.has(head)) approvedPoints += points;
  }

  return {
    approvedPoints,
    countedPoints: input.groupCap == null ? null : Math.min(approvedPoints, input.groupCap),
  };
}
