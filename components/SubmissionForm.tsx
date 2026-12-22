"use client";

import { useState } from "react";
import { parseDriveLink } from "../lib/drive-link";
import { HEADS, LEVELS } from "../lib/options";

type Errors = Record<string, string>;

const FIELD = "w-full rounded-md border border-slate-300 px-3 py-2";

export function SubmissionForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState("");

  function onSubmit(formData: FormData) {
    const get = (k: string) => String(formData.get(k) ?? "").trim();
    const next: Errors = {};

    if (!get("head")) next.head = "Choose an activity head.";
    if (!get("level")) next.level = "Choose a level.";
    if (!get("eventName")) next.eventName = "Enter the event or activity name.";
    if (!get("organizer")) next.organizer = "Enter the organizer.";
    if (!get("activityDate")) next.activityDate = "Enter the activity date.";
    const link = parseDriveLink(get("driveLink"));
    if (!link.ok) next.driveLink = link.message;

    setErrors(next);
    if (Object.keys(next).length > 0 || !link.ok) {
      setDone("");
      return;
    }
    // TODO(Dev A): send to the server (submitActivity) and show friendlyError(code)
    // for duplicate_claim, out_of_period and the other database errors.
    setDone(`Checked. This would be saved as: ${link.cleanUrl}`);
  }

  function field(name: string, label: string, input: React.ReactNode, hint?: string) {
    return (
      <div>
        <label htmlFor={name} className="mb-1 block text-sm font-medium">
          {label}
        </label>
        {input}
        {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
        {errors[name] ? (
          <p role="alert" className="mt-1 text-sm text-red-700">
            {errors[name]}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form action={onSubmit} noValidate className="max-w-2xl space-y-4 rounded-lg border border-slate-200 bg-white p-5">
      {field("head", "Activity head", (
        <select id="head" name="head" defaultValue="" className={FIELD}>
          <option value="">Select</option>
          {HEADS.map((h) => (
            <option key={h.name} value={h.name}>
              Group {h.group}: {h.name}
            </option>
          ))}
        </select>
      ))}
      {field("level", "Level", (
        <select id="level" name="level" defaultValue="" className={FIELD}>
          <option value="">Select</option>
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      ))}
      {field("eventName", "Event or activity name", <input id="eventName" name="eventName" className={FIELD} />)}
      {field("organizer", "Organizer", <input id="organizer" name="organizer" className={FIELD} />)}
      {field("activityDate", "Activity date", <input id="activityDate" name="activityDate" type="date" className={FIELD} />)}
      {field("certificateId", "Certificate ID (if it has one)", <input id="certificateId" name="certificateId" className={FIELD} />)}
      {field("description", "Short description", <textarea id="description" name="description" rows={3} className={FIELD} />)}
      {field(
        "driveLink",
        "Google Drive link to the certificate",
        <input id="driveLink" name="driveLink" inputMode="url" className={FIELD} />,
        "Share the file as Anyone with the link, Viewer. Never Editor.",
      )}
      {done ? (
        <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800 ring-1 ring-inset ring-green-200">
          {done}
        </p>
      ) : null}
      <button type="submit" className="rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700">
        Submit for verification
      </button>
    </form>
  );
}
