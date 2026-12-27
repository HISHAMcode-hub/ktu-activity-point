import { Suspense } from "react";
import {
  AdminRulesManager,
  type ActivityHeadRuleRow,
  type GroupLimitRow,
} from "../../../components/AdminRulesManager";
import { PageHeader } from "../../../components/ui/PageHeader";
import { Skeleton } from "../../../components/ui/Skeleton";
import { requireRole } from "../../../lib/auth";
import { createClient } from "../../../lib/supabase/server";

type RuleRow = {
  rule_kind: "fixed" | "per_unit" | "level_based" | "tiered";
  fixed_points: number | null;
  points_per_unit: number | null;
  unit_name: string | null;
};

function summarizeRule(rule: RuleRow | null): string {
  if (!rule) return "No rule";
  if (rule.rule_kind === "fixed") return `Fixed ${rule.fixed_points ?? 0} pts`;
  if (rule.rule_kind === "per_unit") return `${rule.points_per_unit ?? 0} pts / ${rule.unit_name ?? "unit"}`;
  if (rule.rule_kind === "level_based") return "By level";
  return "Tiered options";
}

async function RulesContent() {
  await requireRole("administrator");
  const supabase = await createClient();

  const [groupsRes, limitsRes, headsRes] = await Promise.all([
    supabase.from("activity_groups").select("id, code, name, display_order").order("display_order"),
    supabase.from("group_point_limits").select("id, activity_group_id, category, minimum_points, cap_points"),
    supabase
      .from("activity_heads")
      .select("id, activity_group_id, code, name, max_points_per_student, is_active, point_rules(rule_kind, fixed_points, points_per_unit, unit_name)"),
  ]);

  if (groupsRes.error || limitsRes.error || headsRes.error) {
    return (
      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        Activity rules could not be loaded. Please try again.
      </p>
    );
  }

  const groupById = new Map((groupsRes.data ?? []).map((g) => [g.id, g]));
  const categoryOrder = { regular: 0, lateral: 1, pwd: 2 };

  const limits: GroupLimitRow[] = (limitsRes.data ?? [])
    .map((row) => ({
      id: row.id,
      groupName: groupById.get(row.activity_group_id)?.name ?? "Group",
      groupOrder: groupById.get(row.activity_group_id)?.display_order ?? 99,
      category: row.category as GroupLimitRow["category"],
      minimumPoints: Number(row.minimum_points),
      capPoints: row.cap_points === null ? null : Number(row.cap_points),
    }))
    .sort((a, b) => a.groupOrder - b.groupOrder || categoryOrder[a.category] - categoryOrder[b.category]);

  const heads: ActivityHeadRuleRow[] = (headsRes.data ?? [])
    .map((row) => {
      const group = groupById.get(row.activity_group_id);
      const rawRule = row.point_rules as unknown as RuleRow | RuleRow[] | null;
      const rule = Array.isArray(rawRule) ? (rawRule[0] ?? null) : rawRule;
      return {
        id: row.id,
        groupCode: group?.code ?? "unknown",
        groupName: group?.name ?? "Group",
        code: row.code,
        name: row.name,
        maxPoints: row.max_points_per_student === null ? null : Number(row.max_points_per_student),
        isActive: row.is_active,
        ruleSummary: summarizeRule(rule),
      };
    })
    .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));

  return <AdminRulesManager limits={limits} heads={heads} />;
}

export default function AdminRulesPage() {
  return (
    <>
      <PageHeader
        title="Activity rules"
        subtitle="Manage KTU 2024 group caps, head maximums, and active status without code changes."
      />
      <Suspense fallback={<Skeleton />}>
        <RulesContent />
      </Suspense>
    </>
  );
}
