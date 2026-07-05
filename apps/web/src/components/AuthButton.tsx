"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { useAuthUser } from "@/hooks/use-auth-user";
import { cn } from "@/lib/utils";

export function AuthButton({ className }: { className?: string }) {
  const router = useRouter();
  const { user, loading, configured } = useAuthUser();

  async function signOut() {
    if (!configured) return;
    const { createClient } = await import("@/lib/supabase/client");
    await createClient().auth.signOut();
    router.refresh();
  }

  if (loading && configured) {
    return (
      <div className={cn("flex h-10 w-20 items-center justify-center", className)}>
        <LoadingSpinner size="sm" label="Loading auth" />
      </div>
    );
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className={cn(
          "rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:brightness-110",
          className,
        )}
      >
        Sign in or register
      </Link>
    );
  }

  const label = user.email?.split("@")[0] ?? "Account";

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <span className="hidden max-w-[120px] truncate text-sm text-zinc-300 sm:inline" title={user.email ?? ""}>
        {label}
      </span>
      <button
        type="button"
        onClick={() => void signOut()}
        className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:bg-white/10"
      >
        Sign out
      </button>
    </div>
  );
}
