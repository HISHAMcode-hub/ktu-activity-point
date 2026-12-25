"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SignOutButton } from "../SignOutButton";

export interface NavLink {
  href: string;
  label: string;
}

export function AppShell({ title, links, children }: { title: string; links: NavLink[]; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      <aside className="sticky top-0 z-10 bg-slate-900 text-white md:h-screen md:w-64 md:shrink-0 print:hidden">
        <div className="px-5 pt-4 pb-3 md:py-7">
          <p className="text-lg font-semibold">Activity Points</p>
          <p className="text-sm text-indigo-200">{title}</p>
        </div>
        <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col">
          {links.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap rounded-md px-4 py-2.5 text-sm font-medium ${
                  active ? "bg-white text-slate-900" : "text-indigo-100 hover:bg-white/10"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
          <SignOutButton />
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-10">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
