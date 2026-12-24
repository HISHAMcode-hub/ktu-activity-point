import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const reviewMigration = readFileSync(
  new URL("../supabase/migrations/202612230002_unit_caps_and_inactive_rules.sql", import.meta.url),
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
