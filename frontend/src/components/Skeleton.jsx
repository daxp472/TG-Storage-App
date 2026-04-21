export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-2xl bg-slate-800/70 ${className}`} />;
}

export function FileCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/70 p-3">
      <Skeleton className="aspect-[4/3] w-full" />
      <div className="mt-3 space-y-3">
        <Skeleton className="h-4 w-3/4" />
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-4 w-16" />
        </div>
      </div>
    </div>
  );
}

export function StatCardSkeleton() {
  return <Skeleton className="h-28 w-full rounded-3xl" />;
}
