"use client";

import Link from "next/link";
import type { ReactNode } from "react";

export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="page-shell flex min-h-screen items-center justify-center px-4 py-12 text-white">
      <div className="glass-card w-full max-w-md rounded-[2rem] p-8 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-300/80">SkyVault</p>
        <h1 className="mt-3 text-3xl font-bold">{title}</h1>
        {description ? (
          <p className="mt-3 text-sm leading-7 text-zinc-400">{description}</p>
        ) : null}
        {children}
        {footer}
      </div>
    </div>
  );
}

export function AuthBrowseLink() {
  return (
    <p className="mt-6 text-center">
      <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-300">
        ← Browse planes without signing in
      </Link>
    </p>
  );
}

export function AuthMessage({
  tone,
  children,
}: {
  tone: "success" | "warning";
  children: ReactNode;
}) {
  const styles =
    tone === "success"
      ? "border-emerald-400/20 bg-emerald-400/5 text-emerald-200"
      : "border-amber-400/20 bg-amber-400/5 text-amber-100";

  return (
    <p className={`mt-4 rounded-2xl border px-4 py-3 text-sm ${styles}`}>{children}</p>
  );
}
