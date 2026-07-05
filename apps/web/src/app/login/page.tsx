import Link from "next/link";

import { AuthFlow } from "@/components/auth/AuthFlow";
import { isSupabaseConfigured, SUPABASE_UNAVAILABLE_MESSAGE } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

function AuthUnavailable() {
  return (
    <div className="page-shell flex min-h-screen items-center justify-center px-4 py-12 text-white">
      <div className="glass-card w-full max-w-md rounded-[2rem] p-8 sm:p-10">
        <h1 className="text-2xl font-bold">Sign-in unavailable</h1>
        <p className="mt-4 text-sm leading-7 text-zinc-400">{SUPABASE_UNAVAILABLE_MESSAGE}</p>
        <Link href="/" className="mt-6 inline-block text-sm text-zinc-500 hover:text-zinc-300">
          ← Back to live planes
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  if (!isSupabaseConfigured()) return <AuthUnavailable />;
  return <AuthFlow defaultMode="signin" />;
}
