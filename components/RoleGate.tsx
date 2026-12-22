import { Suspense, type ReactNode } from "react";
import { requireRole, type AppRole } from "../lib/auth";

async function Check({ role, children }: { role: AppRole; children: ReactNode }) {
  await requireRole(role);
  return children;
}

export function RoleGate({ role, children }: { role: AppRole; children: ReactNode }) {
  return (
    <Suspense fallback={<p className="text-sm text-slate-600">Loading…</p>}>
      <Check role={role}>{children}</Check>
    </Suspense>
  );
}
