export type ReviewDecision = "approved" | "needs_fix" | "rejected" | "revoked";

export function isUuid(value: unknown): value is string {
  return typeof value === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function isReviewDecision(value: unknown): value is ReviewDecision {
  return value === "approved" || value === "needs_fix" || value === "rejected" || value === "revoked";
}

export function isValidReviewPoints(status: ReviewDecision, points: unknown): boolean {
  return status !== "approved"
    || (typeof points === "number" && Number.isFinite(points) && points >= 0);
}
