import type { ReactNode } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { RoleGate } from "../../components/RoleGate";

const LINKS = [
  { href: "/sfa", label: "Pending queue" },
  { href: "/sfa/approved", label: "Approved" },
  { href: "/sfa/students", label: "Students" },
  { href: "/sfa/reports", label: "Reports" },
];

export default function SfaLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell title="Senior Faculty Advisor" links={LINKS}>
      <RoleGate role="sfa">{children}</RoleGate>
    </AppShell>
  );
}
