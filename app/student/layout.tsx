import type { ReactNode } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { RoleGate } from "../../components/RoleGate";

const LINKS = [
  { href: "/student", label: "Dashboard" },
  { href: "/student/submit", label: "New submission" },
  { href: "/student/submissions", label: "My submissions" },
  { href: "/student/statement", label: "Statement" },
];

export default function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell title="Student" links={LINKS}>
      <RoleGate role="student">{children}</RoleGate>
    </AppShell>
  );
}
