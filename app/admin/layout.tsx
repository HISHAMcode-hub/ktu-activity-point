import type { ReactNode } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { RoleGate } from "../../components/RoleGate";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/setup", label: "Departments & batches" },
  { href: "/admin/accounts", label: "Students & accounts" },
  { href: "/admin/faculty", label: "Faculty requests" },
  { href: "/admin/rules", label: "Activity rules" },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell title="Administrator" links={LINKS}>
      <RoleGate role="administrator">{children}</RoleGate>
    </AppShell>
  );
}
