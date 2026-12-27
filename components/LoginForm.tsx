"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "../lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [show, setShow] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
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
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex items-center rounded-lg border border-slate-300 focus-within:border-[#102a56] focus-within:ring-2 focus-within:ring-[#102a56]/20">
        <input aria-label="Email" placeholder="Email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-transparent px-4 py-3 outline-none" />
      </div>
      <div className="flex items-center rounded-lg border border-slate-300 focus-within:border-[#102a56] focus-within:ring-2 focus-within:ring-[#102a56]/20">
        <input aria-label="Password" placeholder="Password" type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-transparent px-4 py-3 outline-none" />
        <button type="button" onClick={() => setShow(!show)} aria-pressed={show} className="px-4 text-sm font-medium">{show ? "Hide" : "Show"}</button>
      </div>
      {message ? <p role="status" className="text-sm text-slate-700">{message}</p> : null}
      <button type="submit" className="w-full rounded-lg bg-[#102a56] px-4 py-3 font-medium text-white hover:bg-[#1b3a70]">
        Login
      </button>
    </form>
  );
}
