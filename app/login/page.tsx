import { Suspense } from "react";
import { GoogleSignInButton } from "../../components/GoogleSignInButton";
import { LoginNotice } from "../../components/LoginNotice";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-900">
      <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6">
        <h1 className="mb-1 text-xl font-semibold">Sign in</h1>
        <p className="mb-5 text-sm text-slate-600">KTU Activity Point Management System</p>
        <Suspense fallback={null}>
          <LoginNotice />
        </Suspense>
        <GoogleSignInButton />
      </div>
    </main>
  );
}
