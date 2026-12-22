// One place for the wording of errors that come back from the data layer.
// Dev A: send the code names below (or tell Dev B the real ones).

const MESSAGES: Record<string, string> = {
  duplicate_claim: "This certificate has already been submitted. Check your list or ask your SFA.",
  out_of_period: "The activity date is outside your period of study. Check the date or ask your SFA.",
  invalid_link: "The Google Drive link is not valid. Copy it again from the Share dialog.",
  invalid_transition: "This submission cannot be changed in its current status.",
  not_allowed: "You do not have permission to do this.",
  reason_required: "Please give a reason.",
};

export function friendlyError(code?: string): string {
  if (code && MESSAGES[code]) return MESSAGES[code];
  return "Something went wrong. Please try again, and tell your SFA if it keeps happening.";
}
