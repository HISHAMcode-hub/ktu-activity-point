import { describe, it, expect } from "vitest";
import { safeNext } from "./auth-redirect";

describe("safeNext", () => {
  it("keeps normal paths", () => {
    expect(safeNext("/student")).toBe("/student");
    expect(safeNext("/sfa/reports?x=1")).toBe("/sfa/reports?x=1");
  });
  it("falls back to the home page when empty", () => {
    expect(safeNext(null)).toBe("/");
    expect(safeNext("")).toBe("/");
  });
  it("refuses other websites", () => {
    expect(safeNext("https://evil.com")).toBe("/");
    expect(safeNext("//evil.com")).toBe("/");
    expect(safeNext("/\\evil.com")).toBe("/");
    expect(safeNext("evil.com")).toBe("/");
  });
  it("refuses control characters that browsers ignore", () => {
    expect(safeNext("/\t/evil.com")).toBe("/");
    expect(safeNext("/\n/evil.com")).toBe("/");
  });
});
