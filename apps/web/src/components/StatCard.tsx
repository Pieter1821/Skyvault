import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/Skeleton";

export function StatCard({
  label,
  value,
  hint,
  className,
  loading,
}: {
  label: string;
  value: string | number;
  hint?: string;
  className?: string;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div className={cn("glass-card rounded-3xl p-5", className)}>
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-4 h-9 w-16" />
        <Skeleton className="mt-3 h-4 w-32" />
      </div>
    );
  }

  return (
    <div className={cn("glass-card rounded-3xl p-5 transition hover:border-amber-400/20", className)}>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">{label}</p>
      <p className="mt-2 text-3xl font-bold text-white">{value}</p>
      {hint ? <p className="mt-2 text-sm leading-6 text-zinc-400">{hint}</p> : null}
    </div>
  );
}
