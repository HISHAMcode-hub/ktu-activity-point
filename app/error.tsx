"use client";

// Shown when something unexpected breaks. The technical message is not shown
// to the user (it could reveal internals). Dev A: log errors on the server.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 p-6 text-center text-slate-900">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-sm text-slate-600">Please try again. If it keeps happening, tell your SFA or administrator.</p>
      <button type="button" onClick={() => reset()} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
        Try again
      </button>
    </main>
  );
}
