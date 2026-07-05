"use client";

import Link from "next/link";

export function SignInPrompt({
  next = "/settings",
  title = "Sign in to save your location permanently.",
  description = "Without an account you can still browse live planes, but your settings won't stick across devices.",
  className = "mt-6",
}: {
  next?: string;
  title?: string;
  description?: string;
  className?: string;
}) {
  const loginHref = `/login?next=${encodeURIComponent(next)}`;
  const signUpHref = `/auth/sign-up?next=${encodeURIComponent(next)}`;

  return (
    <div className={`rounded-3xl border border-amber-400/20 bg-amber-400/5 p-5 ${className}`}>
      <p className="text-sm font-medium leading-7 text-amber-100">{title}</p>
      <p className="mt-2 text-sm leading-7 text-amber-100/80">{description}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link
          href={loginHref}
          className="inline-flex rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:brightness-110"
        >
          Sign in
        </Link>
        <Link
          href={signUpHref}
          className="inline-flex rounded-2xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-white/10"
        >
          Create account
        </Link>
      </div>
    </div>
  );
}
