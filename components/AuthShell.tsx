import Link from "next/link";
import type { ReactNode } from "react";

function Art() {
  return (
    <svg viewBox="0 0 400 300" aria-hidden="true" className="w-full max-w-md">
      <circle cx="200" cy="150" r="130" fill="#fff" opacity=".08" />
      <circle cx="200" cy="150" r="90" fill="#fff" opacity=".08" />
      <rect x="90" y="70" width="190" height="170" rx="18" fill="#fff" />
      <rect x="112" y="94" width="90" height="10" rx="5" fill="#4f3ff0" />
      <rect x="112" y="114" width="140" height="8" rx="4" fill="#cbc8ff" />
      {[[118, 45], [152, 70], [186, 55], [220, 92]].map(([x, h]) => (
        <rect key={x} x={x} y={220 - h} width="22" height={h} rx="6" fill="#8b7fff" />
      ))}
      <circle cx="286" cy="78" r="36" fill="#ffc857" />
      <path d="M270 79l11 11 21-22" fill="none" stroke="#15173a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M92 204l-44 20 44 20 44-20z" fill="#15173a" />
      <path d="M68 236v18c12 12 36 12 48 0v-18" fill="#2b2f66" />
      <path d="M48 224v32" stroke="#ffc857" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="grid min-h-screen bg-slate-50 text-slate-900 lg:grid-cols-2">
      <section className="flex flex-col items-center justify-center gap-6 bg-gradient-to-br from-[#4f3ff0] via-[#3d2fd1] to-[#15173a] p-8 text-center text-white">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#ffc857]">KTU Activity Points</p>
        <h2 className="max-w-md text-3xl font-semibold">Every activity counted, all in one place.</h2>
        <div className="hidden w-full justify-center sm:flex">
          <Art />
        </div>
      </section>
      <section className="flex flex-col items-center justify-center gap-4 p-6">
        <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-8 shadow-xl shadow-[#4f3ff0]/10">
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-slate-600">{subtitle}</p>
          {children}
        </div>
        <Link href="/privacy" className="text-xs text-slate-500 underline">Privacy policy</Link>
      </section>
    </main>
  );
}
