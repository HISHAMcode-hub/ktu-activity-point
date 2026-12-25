import { describe, expect, it } from "vitest";
import { isReviewDecision, isUuid, isValidReviewPoints } from "./action-validation";

describe("server action input validation", () => {
  it("accepts UUID references and rejects malformed or non-string identifiers", () => {
    expect(isUuid("38a5024c-3892-4dd5-b027-66b6cecf9e51")).toBe(true);
    expect(isUuid("../admin")).toBe(false);
    expect(isUuid(null)).toBe(false);
  });

  it("allows only the supported review transitions at the action boundary", () => {
    expect(isReviewDecision("approved")).toBe(true);
    expect(isReviewDecision("revoked")).toBe(true);
    expect(isReviewDecision("withdrawn")).toBe(false);
    expect(isReviewDecision({})).toBe(false);
  });

  it("rejects missing, negative, infinite, and non-numeric approval points", () => {
    expect(isValidReviewPoints("approved", 0)).toBe(true);
    expect(isValidReviewPoints("approved", null)).toBe(false);
    expect(isValidReviewPoints("approved", -1)).toBe(false);
    expect(isValidReviewPoints("approved", Infinity)).toBe(false);
    expect(isValidReviewPoints("approved", "5")).toBe(false);
  });

  it("does not require approval points for non-approval decisions", () => {
    expect(isValidReviewPoints("needs_fix", null)).toBe(true);
  });
});
