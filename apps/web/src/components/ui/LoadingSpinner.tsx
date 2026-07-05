import { cn } from "@/lib/utils";

export function LoadingSpinner({
  size = "md",
  label = "Loading",
  className,
}: {
  size?: "sm" | "md" | "lg";
  label?: string;
  className?: string;
}) {
  const sizeClass =
    size === "sm" ? "h-5 w-5 border-2" : size === "lg" ? "h-12 w-12 border-[3px]" : "h-8 w-8 border-2";

  return (
    <div className={cn("flex flex-col items-center justify-center gap-3", className)} role="status">
      <div
        className={cn(
          "animate-spin rounded-full border-amber-400/30 border-t-amber-300",
          sizeClass,
        )}
        aria-hidden
      />
      <span className="sr-only">{label}</span>
    </div>
  );
}
