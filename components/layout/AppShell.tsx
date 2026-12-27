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
            className={`whitespace-nowrap rounded-md px-4 py-2.5 text-sm font-medium ${
              active ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"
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
      <aside className="border-b border-slate-200 bg-white md:border-r md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 print:hidden">
        <div className="flex items-center gap-3 px-5 pt-4 pb-3 md:py-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/gcek-logo.jpg" alt="" className="w-11" />
          <div>
            <p className="font-semibold leading-tight">Activity Tracker</p>
            <p className="text-sm text-slate-500">{title}</p>
          </div>
        </div>
        <nav aria-label="Main" className="flex flex-wrap gap-1 px-3 pb-3 md:flex-col md:flex-nowrap">
          <Suspense fallback={<SidebarLinks links={links} />}>
            <ActiveSidebarLinks links={links} />
          </Suspense>
          <SignOutButton />
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-10">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
