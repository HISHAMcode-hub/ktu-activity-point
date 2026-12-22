import type { ReactNode } from "react";
import { AppShell } from "../../components/layout/AppShell";

const LINKS = [
  { href: "/sfa", label: "Pending queue" },
  { href: "/sfa/reports", label: "Reports" },
];

export default function SfaLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell title="Senior Faculty Advisor" links={LINKS}>
      {children}
    </AppShell>
  );
}
