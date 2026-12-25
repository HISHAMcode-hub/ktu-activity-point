import { Suspense, type ReactNode } from "react";
import { Skeleton } from "./ui/Skeleton";
import { requireRole, type AppRole } from "../lib/auth";

async function Check({ role, children }: { role: AppRole; children: ReactNode }) {
  await requireRole(role);
  return children;
}

export function RoleGate({ role, children }: { role: AppRole; children: ReactNode }) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Check role={role}>{children}</Check>
    </Suspense>
  );
}
