"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { SignOutButton } from "../SignOutButton";

export interface NavLink {
  href: string;
  label: string;
}

function SidebarLinks({ links, activePath }: { links: NavLink[]; activePath?: string }) {
  return (
    <>
      {links.map((l) => {
        const active = activePath === l.href;
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium ${
              active ? "bg-blue-600 text-white" : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </>
  );
}

function ActiveSidebarLinks({ links }: { links: NavLink[] }) {
  const pathname = usePathname();
  return <SidebarLinks links={links} activePath={pathname} />;
}

export function AppShell({ title, links, children }: { title: string; links: NavLink[]; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      <aside className="border-b border-slate-200 bg-white md:w-60 md:shrink-0 md:border-b-0 md:border-r">
        <div className="px-4 py-4">
          <p className="text-xs uppercase tracking-wide text-slate-500">KTU Activity Points</p>
          <p className="text-lg font-semibold">{title}</p>
        </div>
        <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-2 pb-3 md:flex-col md:pb-4">
          <Suspense fallback={<SidebarLinks links={links} />}>
            <ActiveSidebarLinks links={links} />
          </Suspense>
          <SignOutButton />
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">
        {children}
      </main>
    </div>
  );
}
