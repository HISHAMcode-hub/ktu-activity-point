import type { ReactNode } from "react";
import { AppShell } from "../../components/layout/AppShell";

const LINKS = [
  { href: "/student", label: "Dashboard" },
  { href: "/student/submit", label: "New submission" },
  { href: "/student/submissions", label: "My submissions" },
];

export default function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell title="Student" links={LINKS}>
      {children}
    </AppShell>
  );
}
