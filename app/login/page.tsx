import { LoginForm } from "../../components/LoginForm";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen bg-slate-50 text-slate-900 md:grid-cols-2">
      <div className="flex flex-col justify-end bg-slate-900 p-8 text-white md:p-14">
        <p className="text-4xl font-semibold tracking-tight md:text-6xl">Every activity, counted.</p>
        <p className="mt-4 max-w-sm text-indigo-200">Submit your certificates, follow each review and see how far you are from the KTU minimum.</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm rounded-lg bg-white p-7 shadow-xl shadow-indigo-900/10">
          <h1 className="mb-5 text-2xl font-semibold">Sign in</h1>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
