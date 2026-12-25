export function Skeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-4 motion-safe:animate-pulse">
      <div className="h-9 w-1/2 rounded-md bg-slate-200" />
      <div className="h-32 rounded-lg bg-slate-200" />
      <div className="h-32 rounded-lg bg-slate-200" />
    </div>
  );
}
