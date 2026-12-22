import Link from "next/link";

const ROLES = [
  { href: "/student", title: "Student", text: "Submit activities and track your points." },
  { href: "/sfa", title: "SFA", text: "Review submissions and run reports." },
];

export default function Home() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl bg-slate-50 p-6 text-slate-900 md:p-12">
      <h1 className="text-3xl font-semibold">KTU Activity Point Management System</h1>
      <p className="mt-2 text-slate-600">
        Demo screens with sample data. Choose a role to look around. Real sign-in is added with Supabase Auth.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {ROLES.map((r) => (
          <Link key={r.href} href={r.href} className="rounded-lg border border-slate-200 bg-white p-5 hover:border-blue-400">
            <p className="text-lg font-semibold">{r.title}</p>
            <p className="mt-1 text-sm text-slate-600">{r.text}</p>
          </Link>
        ))}
      </div>
      <p className="mt-8 text-sm">
        <Link href="/login" className="text-blue-700 underline">
          Go to the sign-in screen
        </Link>
      </p>
    </main>
  );
}
