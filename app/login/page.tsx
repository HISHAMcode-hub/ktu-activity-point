import { Suspense } from "react";
import { AuthShell } from "../../components/AuthShell";
import { GoogleSignInButton } from "../../components/GoogleSignInButton";
import { GoogleOneTap } from "../../components/GoogleOneTap";
import { LoginForm } from "../../components/LoginForm";
import { LoginNotice } from "../../components/LoginNotice";

export default function LoginPage() {
  return (
    <AuthShell title="Sign in to continue">
      <Suspense fallback={null}>
        <LoginNotice />
      </Suspense>
      <LoginForm />
      <div className="my-4 flex items-center gap-3 text-xs text-slate-400 before:h-px before:flex-1 before:bg-slate-200 after:h-px after:flex-1 after:bg-slate-200">
        or
      </div>
      <GoogleSignInButton />
      <GoogleOneTap />
    </AuthShell>
  );
}
