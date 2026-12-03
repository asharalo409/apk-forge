/* Skeleton placeholders shown while lists load — shimmer blocks shaped like
   the real build cards, so the page does not jump when data arrives. */
export function BuildListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="mt-6 space-y-4" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="card p-5">
          <div className="flex items-start gap-3">
            <div className="skeleton h-11 w-11 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-4 w-2/5 rounded-md" />
              <div className="skeleton h-3 w-3/5 rounded-md" />
            </div>
            <div className="skeleton h-6 w-20 rounded-full" />
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <div className="skeleton h-3 rounded-md" />
            <div className="skeleton h-3 rounded-md" />
            <div className="skeleton h-3 rounded-md" />
          </div>
          <div className="mt-4 flex gap-2">
            <div className="skeleton h-8 w-28 rounded-xl" />
            <div className="skeleton h-8 w-24 rounded-xl" />
            <div className="skeleton h-8 w-24 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StatSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="card p-5">
          <div className="skeleton h-10 w-10 rounded-xl" />
          <div className="skeleton mt-4 h-7 w-16 rounded-md" />
          <div className="skeleton mt-2 h-3 w-24 rounded-md" />
        </div>
      ))}
    </div>
  );
}
