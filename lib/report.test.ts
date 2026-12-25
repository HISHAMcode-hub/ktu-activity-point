import { describe, expect, it } from "vitest";
import { assembleProgress, selectChaseRows } from "./report";

describe("assembleProgress", () => {
  const groups = [{ id: "g1" }, { id: "g2" }, { id: "g3" }];
  const students = [{
    id: "s1", student_identifier: "A01", category: "regular",
    profiles: { full_name: "Student One" },
  }];

  it("computes complete totals from counted group points", () => {
    expect(assembleProgress(students, groups, [
      { student_id: "s1", activity_group_id: "g1", minimum_points: "10", counted_points: "12" },
      { student_id: "s1", activity_group_id: "g2", minimum_points: "10", counted_points: "10" },
      { student_id: "s1", activity_group_id: "g3", minimum_points: "10", counted_points: "11" },
    ])).toMatchObject([{ total: 33, requiredTotal: 30, complete: true }]);
  });

  it("keeps totals unknown and incomplete when a category cap is unresolved", () => {
    expect(assembleProgress(students, groups, [
      { student_id: "s1", activity_group_id: "g1", minimum_points: 10, counted_points: 10 },
      { student_id: "s1", activity_group_id: "g2", minimum_points: 10, counted_points: null },
      { student_id: "s1", activity_group_id: "g3", minimum_points: 10, counted_points: 10 },
    ])).toMatchObject([{ total: null, complete: false }]);
  });

  it("does not mistake missing group rows for a complete report", () => {
    expect(assembleProgress(students, groups, [])).toMatchObject([{
      groups: [{ counted: null }, { counted: null }, { counted: null }],
      total: null,
      complete: false,
    }]);
  });

  it("keeps a report incomplete if the group catalogue is unexpectedly empty", () => {
    expect(assembleProgress(students, [], [])).toMatchObject([{
      groups: [], total: null, complete: false,
    }]);
  });

  it("does not list an unknown cap as a confirmed chase deficit", () => {
    const [row] = assembleProgress(students, groups, [
      { student_id: "s1", activity_group_id: "g1", minimum_points: 10, counted_points: 8 },
      { student_id: "s1", activity_group_id: "g2", minimum_points: 10, counted_points: null },
      { student_id: "s1", activity_group_id: "g3", minimum_points: 10, counted_points: 10 },
    ]);
    expect(selectChaseRows([row])).toEqual([row]);
    expect(selectChaseRows([{
      ...row,
      groups: row.groups.map((group) => ({ ...group, counted: null })),
    }])).toEqual([]);
  });
});
