"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "../lib/supabase/client";

type GoogleId = {
  initialize(config: Record<string, unknown>): void;
  prompt(): void;
  cancel(): void;
};

const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export function GoogleOneTap() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  if (!clientId) return null;

  async function start() {
    const google = (window as unknown as { google: { accounts: { id: GoogleId } } }).google.accounts.id;
    // Google receives the hashed nonce; Supabase checks it against the raw one.
    const nonce = crypto.randomUUID();
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(nonce));
    const hashed = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");

    google.initialize({
      client_id: clientId,
      nonce: hashed,
      hd: "gcek.ac.in",
      use_fedcm_for_prompt: true,
      callback: async ({ credential }: { credential: string }) => {
        const { error } = await createClient().auth.signInWithIdToken({ provider: "google", token: credential, nonce });
        if (error) setMessage("Sign-in failed. Use your college account.");
        else router.push("/");
      },
    });
    google.prompt();
  }

  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" onReady={() => void start()} />
      {message && <p role="alert" className="mt-2 text-sm text-red-600">{message}</p>}
    </>
  );
}
