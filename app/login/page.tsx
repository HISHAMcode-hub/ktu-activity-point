import { Suspense } from "react";
import { AuthShell } from "../../components/AuthShell";
import { GoogleSignInButton } from "../../components/GoogleSignInButton";
import { GoogleOneTap } from "../../components/GoogleOneTap";
import { LoginForm } from "../../components/LoginForm";
import { LoginNotice } from "../../components/LoginNotice";

export default function LoginPage() {
  return (
    <AuthShell title="Welcome" subtitle="Sign in to continue.">
      <Suspense fallback={null}>
        <LoginNotice />
      </Suspense>
      <GoogleSignInButton />
      <GoogleOneTap />
      <details className="mt-6 border-t border-slate-200 pt-4">
        <summary className="cursor-pointer text-center text-sm font-medium text-blue-600">Sign in with email and password</summary>
        <div className="mt-4">
          <LoginForm />
        </div>
      </details>
    </AuthShell>
  );
}
