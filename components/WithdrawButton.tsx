"use client";

import { useState, useTransition } from "react";
import { withdrawSubmission } from "../app/student/submit/actions";

export function WithdrawButton({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();

  function onClick() {
    if (!confirming) return setConfirming(true);
    start(async () => {
      const res = await withdrawSubmission(id);
      setMessage(res.ok ? "" : res.message);
    });
  }

  return (
    <>
      <button type="button" disabled={pending} onClick={onClick} className="mt-2 block text-sm text-red-700 underline disabled:opacity-60">
        {confirming ? "Confirm withdraw" : "Withdraw"}
      </button>
      {message && <p role="alert" className="text-red-700">{message}</p>}
    </>
  );
}
