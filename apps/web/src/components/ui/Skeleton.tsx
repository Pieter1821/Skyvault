import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton-shimmer rounded-2xl bg-white/5", className)} aria-hidden />;
}

export function StatCardSkeleton() {
  return (
    <div className="glass-card rounded-3xl p-5">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-4 h-9 w-16" />
      <Skeleton className="mt-3 h-4 w-32" />
    </div>
  );
}

export function AircraftTableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-white/10">
      <div className="space-y-3 border-b border-white/10 p-4">
        <Skeleton className="h-11 w-full max-w-md" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-24 rounded-full" />
          ))}
        </div>
      </div>
      <div className="divide-y divide-white/5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-4">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="hidden h-4 w-16 sm:block" />
            <Skeleton className="hidden h-4 w-28 md:block" />
            <Skeleton className="hidden h-4 w-16 lg:block" />
            <Skeleton className="ml-auto h-6 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AircraftPanelSkeleton() {
  return (
    <div className="glass-card rounded-3xl p-6">
      <div className="flex justify-between">
        <div className="space-y-2">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="h-8 w-16 rounded-xl" />
      </div>
      <Skeleton className="mt-5 h-24 w-full rounded-2xl" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex justify-between gap-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-32" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-5 h-10 w-full rounded-2xl" />
    </div>
  );
}

export function CalendarSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-white/10">
      <div className="divide-y divide-white/5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="hidden h-4 w-28 sm:block" />
            <Skeleton className="hidden h-4 w-28 md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function PageHeaderSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-10 w-64 max-w-full" />
      <Skeleton className="h-5 w-full max-w-xl" />
      <Skeleton className="h-5 w-3/4 max-w-lg" />
    </div>
  );
}
