"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "../lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  async function onSubmit() {
    if (!email.trim() || !password) {
      setMessage("Enter your email and password.");
      return;
    }
    setMessage("Signing in…");
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setMessage("Sign-in failed. Check your email and password.");
      return;
    }
    router.push("/");
  }

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-medium">
          Email
        </label>
        <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-md border border-slate-300 px-3 py-2" />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-medium">
          Password
        </label>
        <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-md border border-slate-300 px-3 py-2" />
      </div>
      {message ? <p role="status" className="text-sm text-slate-700">{message}</p> : null}
      <button type="button" onClick={onSubmit} className="w-full rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700">
        Sign in
      </button>
      <p className="text-xs text-slate-500">Accounts are created by your administrator. There is no public sign-up.</p>
    </div>
  );
}
