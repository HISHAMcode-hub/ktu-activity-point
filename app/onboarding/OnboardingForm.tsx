"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormSection } from "../../components/ui/FormSection";
import { createClient } from "../../lib/supabase/client";

export type Batch = { id: string; label: string };

const field = "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2";

export function OnboardingForm({ batches }: { batches: Batch[] }) {
  const [role, setRole] = useState<"student" | "faculty" | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setBusy(true);
    setMessage("");
    const supabase = createClient();
    const { error } = role === "student"
      ? await supabase.rpc("register_student", {
          p_register_no: data.identifier, p_batch_id: data.batch, p_category: data.category,
          p_joining: data.joining, p_graduation: data.graduation,
        })
      : await supabase.rpc("request_faculty", {
          p_full_name: data.fullName, p_designation: data.designation, p_batch_id: data.batch,
        });
    if (error) {
      setBusy(false);
      setMessage(error.code === "23505" ? "That register number is already registered. Contact your administrator." : "Could not save. Check the details and try again.");
      return;
    }
    router.push("/");
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {(["student", "faculty"] as const).map((r) => (
          <button key={r} type="button" aria-pressed={role === r} onClick={() => setRole(r)}
            className={`rounded-lg border p-4 font-medium ${role === r ? "border-[#102a56] bg-[#102a56] text-white" : "border-slate-300 bg-white"}`}>
            {r === "student" ? "I am a student" : "I am a faculty advisor"}
          </button>
        ))}
      </div>
      {role && (
        <form key={role} onSubmit={submit} className="space-y-5">
          <FormSection title="Your details">
          {role === "student" ? (
            <label className="block text-sm font-medium">KTU registration number (KNR)
              <input name="identifier" required placeholder="KNR..." className={`${field} uppercase`} />
            </label>
          ) : (
            <>
              <label className="block text-sm font-medium">Full name<input name="fullName" autoComplete="name" required className={field} /></label>
              <label className="block text-sm font-medium">Designation<input name="designation" placeholder="Assistant Professor" required className={field} /></label>
            </>
          )}
          </FormSection>
          <FormSection title="Class details">
          <label className="block text-sm font-medium">{role === "student" ? "Your batch" : "Batch you advise"}
            <select name="batch" required defaultValue="" className={field}>
              <option value="" disabled>Select a batch</option>
              {batches.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
            </select>
          </label>
          {role === "student" && (
            <>
              <label className="block text-sm font-medium">Category
                <select name="category" className={field}>
                  <option value="regular">Regular</option>
                  <option value="lateral">Lateral entry</option>
                  <option value="pwd">PwD</option>
                </select>
              </label>
              <label className="block text-sm font-medium">
                Date of joining
                <input name="joining" type="date" required className={field} />
                <span className="mt-1 block text-xs font-normal text-slate-500">
                  An approximate date is fine (e.g., 1 Aug of your joining year). Only used to flag certificates from before you joined.
                </span>
              </label>
              <label className="block text-sm font-medium">
                Expected graduation date
                <input name="graduation" type="date" required className={field} />
                <span className="mt-1 block text-xs font-normal text-slate-500">
                  An approximate date is fine (e.g., 30 Jun of your graduation year, like 2029). Just make sure the year is right.
                </span>
              </label>
            </>
          )}
          </FormSection>
          {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-md bg-[#102a56] px-4 py-2.5 font-medium text-white disabled:opacity-50">
            {role === "student" ? "Register" : "Send for approval"}
          </button>
        </form>
      )}
    </div>
  );
}
