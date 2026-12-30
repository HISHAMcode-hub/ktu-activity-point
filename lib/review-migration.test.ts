import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const reviewMigration = readFileSync(
  new URL("../supabase/migrations/202612230002_unit_caps_and_inactive_rules.sql", import.meta.url),
  "utf8",
);
const rlsFixMigration = readFileSync(
  new URL("../supabase/migrations/202612240001_fix_profiles_rls_recursion.sql", import.meta.url),
  "utf8",
);
const handbookBucketsMigration = readFileSync(
  new URL("../supabase/migrations/202612250001_handbook_shared_cap_buckets.sql", import.meta.url),
  "utf8",
);
const multiSfaMigration = readFileSync(
  new URL("../supabase/migrations/202612300003_multi_sfa_per_batch.sql", import.meta.url),
  "utf8",
);

describe("review_submission migration contract", () => {
  it("validates a tiered option against the rule for the submitted activity head", () => {
    expect(reviewMigration).toMatch(/o\.id\s*=\s*sub\.point_rule_option_id\s+and\s+r\.activity_head_id\s*=\s*sub\.activity_head_id/);
    expect(reviewMigration).toMatch(/o\.id\s*=\s*sub\.point_rule_option_id\s+and\s+o\.point_rule_id\s*=\s*r\.id/);
    expect(reviewMigration).toContain("Selected point option does not belong to this activity");
  });

  it("rejects missing options for tiered rules and options on non-tiered rules", () => {
    expect(reviewMigration).toContain("if sub.point_rule_option_id is null or not exists (");
    expect(reviewMigration).toContain("This activity does not accept a point option");
  });
});

describe("migration 010 and 011 contracts", () => {
  it("uses security definer is_active_profile() to avoid profiles RLS recursion", () => {
    expect(rlsFixMigration).toContain("create or replace function public.is_active_profile()");
    expect(rlsFixMigration).toContain("security definer");
    expect(rlsFixMigration).not.toMatch(/create policy[\s\S]*from public\.profiles/i);
  });

  it("adds confirmed Table 2 shared cap buckets without activating unresolved heads", () => {
    expect(handbookBucketsMigration).toContain("'g1_nss_ncc'");
    expect(handbookBucketsMigration).toContain("'g1_health_safety'");
    expect(handbookBucketsMigration).toContain("'g2_workshop_poster'");
    expect(handbookBucketsMigration).not.toContain("'2.12'");
    expect(handbookBucketsMigration).not.toContain("'2.21'");
  });

  it("allows multiple active SFAs per student and assigns all batch advisors", () => {
    expect(multiSfaMigration).toContain("sfa_assignments_one_active_per_pair_uidx");
    expect(multiSfaMigration).toContain("public.remove_student_sfa(");
    expect(multiSfaMigration).not.toContain("This batch already has a faculty advisor");
    expect(multiSfaMigration).not.toContain("limit 1");
  });
});
