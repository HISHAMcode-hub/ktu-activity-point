import { describe, expect, it } from "vitest";
import { groupScore, submissionMaximum } from "./scoring";

describe("submissionMaximum", () => {
  it("limits per-unit points by units and then by the head maximum", () => {
    expect(submissionMaximum({
      pointsPerUnit: 1,
      units: 50,
      maxUnitsPerStudent: 30,
      headCap: 25,
    })).toBe(25);
  });

  it("uses a rule option and applies a lower head cap", () => {
    expect(submissionMaximum({ optionPoints: 35, fixedPoints: 5, headCap: 20 })).toBe(20);
  });

  it("subtracts approved units and points before suggesting another approval", () => {
    expect(submissionMaximum({
      pointsPerUnit: 1,
      units: 12,
      maxUnitsPerStudent: 30,
      previousApprovedUnits: 24,
      headCap: 100,
      previousAwardedPoints: 5,
    })).toBe(6);
    expect(submissionMaximum({
      fixedPoints: 10,
      headCap: 40,
      previousAwardedPoints: 40,
    })).toBe(0);
  });

  it("leaves unconfigured unit limits open and reports missing rules as unknown", () => {
    expect(submissionMaximum({ pointsPerUnit: 2, units: 12 })).toBe(24);
    expect(submissionMaximum({ pointsPerUnit: 2, units: null })).toBeNull();
    expect(submissionMaximum({ fixedPoints: 5, headActive: false })).toBeNull();
  });

  it("treats a 40-point head maximum as points, not an implicit unit maximum", () => {
    expect(submissionMaximum({
      pointsPerUnit: 1,
      units: 50,
      headCap: 40,
    })).toBe(40);
    expect(submissionMaximum({
      pointsPerUnit: 1,
      units: 50,
      headCap: 40,
      previousApprovedUnits: 20,
      previousAwardedPoints: 39,
    })).toBe(1);
  });
});

describe("groupScore", () => {
  it("applies per-head, shared-bucket, then group caps in that order", () => {
    expect(groupScore({
      approved: [
        { head: "a", points: 18 }, { head: "a", points: 18 },
        { head: "b", points: 20 }, { head: "c", points: 12 },
      ],
      headCaps: { a: 30, b: 40 },
      buckets: [{ cap: 35, heads: ["a", "b"] }],
      groupCap: 40,
    })).toEqual({ approvedPoints: 47, countedPoints: 40 });
  });

  it("keeps uncapped groups unknown while preserving the uncapped total", () => {
    expect(groupScore({
      approved: [{ head: "a", points: 10 }],
      headCaps: {},
      buckets: [],
      groupCap: null,
    })).toEqual({ approvedPoints: 10, countedPoints: null });
  });

  it("does not count a head whose shared bucket is inactive", () => {
    expect(groupScore({
      approved: [{ head: "a", points: 10 }],
      headCaps: {},
      buckets: [{ cap: 20, heads: ["a"], active: false }],
      groupCap: 40,
    })).toEqual({ approvedPoints: 0, countedPoints: 0 });
  });

  it("excludes approved rows whose activity head has been deactivated", () => {
    expect(groupScore({
      approved: [{ head: "a", points: 10, active: false }],
      headCaps: {},
      buckets: [],
      groupCap: 40,
    })).toEqual({ approvedPoints: 0, countedPoints: 0 });
  });
});
