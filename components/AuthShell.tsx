/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { ReactNode } from "react";

const NAVY = "text-[#102a56]";

export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className={`grid min-h-screen bg-gradient-to-br from-[#dbe7f8] via-[#eef3fb] to-white lg:grid-cols-[1.35fr_1fr] ${NAVY}`}>
      <section className="relative hidden flex-col justify-between overflow-hidden lg:flex">
        <div className="flex flex-col items-center gap-8 px-8 pt-16 text-center">
          <div className="flex items-center gap-6">
            <img src="/gcek-logo.jpg" alt="GCE Kannur emblem" className="w-32 mix-blend-multiply" />
            <p className="border-l border-[#102a56]/50 py-4 pl-6 text-left font-serif text-2xl leading-snug xl:text-3xl">
              Government College<br />of Engineering Kannur
            </p>
          </div>
          <div>
            <h2 className="text-4xl xl:text-5xl"><strong>KTU</strong> Activity Tracker</h2>
            <div className="mx-auto my-4 h-0.5 w-14 bg-[#102a56]" />
            <p className="tracking-[0.25em]">Track • Participate • Grow</p>
          </div>
        </div>
        <img src="/gcek-gate.webp" alt="Main gate of GCE Kannur" className="mt-6 w-full [mask-image:linear-gradient(to_bottom,transparent,black_20%)]" />
      </section>

      <section className="flex flex-col items-center justify-center gap-4 p-5">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl shadow-[#102a56]/10">
          <img src="/gcek-logo.jpg" alt="" className="mx-auto w-28" />
          <div className="my-3 flex items-center gap-4 text-sm font-semibold tracking-[0.4em] before:h-px before:flex-1 before:bg-slate-200 after:h-px after:flex-1 after:bg-slate-200">
            GCEK
          </div>
          <p className="mb-1 text-center text-sm text-slate-500 lg:hidden">KTU Activity Tracker</p>
          <h1 className="mb-6 text-center text-xl font-semibold">{title}</h1>
          {children}
        </div>
        <Link href="/privacy" className="text-xs text-slate-500 underline">Privacy policy</Link>
      </section>
    </main>
  );
}
