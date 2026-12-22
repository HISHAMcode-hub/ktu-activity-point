// SAMPLE choices for the submission form. The real activity heads and levels
// come from the rule tables (Dev A, migration 0003). Replace this file with a
// data function once those are readable by students.

export const LEVELS = ["College", "Zonal", "State", "National", "International"] as const;

export const HEADS = [
  { group: 1, name: "Sample technical event" },
  { group: 2, name: "Sample sports activity" },
  { group: 3, name: "Sample volunteering" },
] as const;
