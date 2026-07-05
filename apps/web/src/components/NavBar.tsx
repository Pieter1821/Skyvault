"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthButton } from "@/components/AuthButton";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Live" },
  { href: "/calendar", label: "Calendar" },
  { href: "/settings", label: "Settings" },
];

export function NavBar({ active }: { active?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
        <div>
          <Link href="/" className="text-lg font-bold tracking-wide text-amber-200">
            SkyVault
          </Link>
          <p className="hidden text-xs text-zinc-400 sm:block">Planes near your home</p>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <nav className="flex items-center gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-2xl px-4 py-2 text-sm font-medium transition",
                  active === link.href
                    ? "bg-amber-400/15 text-amber-200"
                    : "text-zinc-300 hover:bg-white/5 hover:text-white",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <AuthButton />
        </div>

        <button
          type="button"
          aria-expanded={open}
          aria-label="Open menu"
          onClick={() => setOpen((value) => !value)}
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white md:hidden"
        >
          {open ? "✕" : "☰"}
        </button>
      </div>

      {open ? (
        <nav className="border-t border-white/10 px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-2xl px-4 py-3 text-sm font-medium",
                  active === link.href
                    ? "bg-amber-400/15 text-amber-200"
                    : "text-zinc-300 hover:bg-white/5",
                )}
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 px-2">
              <AuthButton className="w-full justify-center" />
            </div>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
