import { connection } from "next/server";
import { EmptyState } from "../../../components/ui/EmptyState";
import { PageHeader } from "../../../components/ui/PageHeader";
import { WithdrawButton } from "../../../components/WithdrawButton";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import { createClient } from "../../../lib/supabase/server";
import type { SubmissionStatus } from "../../../types/domain";

type Row = {
  id: string;
  activity_name: string;
  organiser: string;
  activity_date: string;
  status: SubmissionStatus;
  status_reason: string | null;
  awarded_points: number | null;
};

export default async function MySubmissions() {
  await connection();
  const supabase = await createClient();
  // Row Level Security returns only this student's rows.
  const { data, error } = await supabase
    .from("submissions")
    .select("id, activity_name, organiser, activity_date, status, status_reason, awarded_points")
    .order("created_at", { ascending: false });
  const items = (data ?? []) as Row[];

  return (
    <>
      <PageHeader title="My submissions" subtitle="Status of every activity you have submitted." />
      {error ? (
        <p role="alert">Your submissions could not be loaded. Please try again.</p>
      ) : items.length === 0 ? (
        <EmptyState message="You have not submitted anything yet." />
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white text-sm">
          {items.map((s) => (
            <li key={s.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-3">
              <div className="min-w-0">
                <p className="font-medium">{s.activity_name}</p>
                <p className="text-slate-600">{s.organiser}, {s.activity_date}</p>
                {s.status_reason && <p className="text-amber-800">Reason: {s.status_reason}</p>}
              </div>
              <div className="text-right">
                <StatusBadge status={s.status} />
                {s.awarded_points !== null && <p className="mt-1">{s.awarded_points} points</p>}
                {(s.status === "submitted" || s.status === "needs_fix") && <WithdrawButton id={s.id} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
