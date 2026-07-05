"use client";

import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { getErrorDisplay, isRetryableError } from "@/lib/errors";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

export function ErrorBanner({
  error,
  onRetry,
  className,
  variant = "inline",
}: {
  error: unknown;
  onRetry?: () => void;
  className?: string;
  variant?: "inline" | "card" | "fullscreen";
}) {
  const { title, message, hint } = getErrorDisplay(error);
  const canRetry = onRetry && isRetryableError(error);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    setRetrying(false);
  }, [error]);

  async function handleRetry() {
    if (!onRetry) return;
    setRetrying(true);
    onRetry();
  }

  const friendlyTitle = softenTitle(title);
  const friendlyMessage = softenMessage(message);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl border border-amber-400/20 bg-gradient-to-br from-slate-900/90 via-slate-950/95 to-black/90 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl",
        variant === "fullscreen" && "flex min-h-[280px] flex-col items-center justify-center text-center",
        variant === "card" && "p-8",
        className,
      )}
      role="alert"
    >
      <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-amber-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-sky-400/10 blur-3xl" />

      <div className="relative">
        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/10 text-2xl">
          ✈️
        </div>
        <p className="text-lg font-semibold text-amber-100">{friendlyTitle}</p>
        <p className="mt-2 max-w-md text-sm leading-7 text-zinc-300">{friendlyMessage}</p>
        {hint ? (
          <p className="mt-3 rounded-2xl bg-white/5 px-4 py-3 text-sm leading-6 text-zinc-400">
            {softenHint(hint)}
          </p>
        ) : null}

        {retrying ? (
          <div className="mt-5 flex items-center justify-center gap-3 text-sm text-zinc-400">
            <LoadingSpinner size="sm" label="Retrying" />
            <span>Hang tight — trying again…</span>
          </div>
        ) : canRetry ? (
          <button
            type="button"
            onClick={handleRetry}
            className="mt-5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:brightness-110"
          >
            Try again
          </button>
        ) : null}
      </div>
    </div>
  );
}

function softenTitle(title: string): string {
  const map: Record<string, string> = {
    "Connection problem": "Quick pause in the action",
    "Something went wrong": "Something hiccupped",
    "Not found": "Plane not on the radar",
    "Flight data feed problem": "Sky feed is taking a breather",
    "Database problem": "Our records need a moment",
    "Service unavailable": "SkyVault is catching its breath",
    "Too many requests": "Whoa, slow down there",
    "Invalid input": "Check those details",
  };
  return map[title] ?? title;
}

function softenMessage(message: string): string {
  if (/could not reach|network|fetch/i.test(message)) {
    return "We couldn't reach SkyVault just now. No stress — your planes will be back on the board in a jiffy once we're connected again.";
  }
  if (/opensky|feed/i.test(message)) {
    return "The live flight feed is taking a short break. Your saved history and settings are still safe.";
  }
  return message;
}

function softenHint(hint: string): string {
  return hint
    .replace(
      "Make sure the API is running: cd apps/api && uvicorn main:app --reload --port 8000",
      "If you're running SkyVault locally, make sure the API is switched on in your terminal.",
    )
    .replace("Check the API terminal for error details.", "Peek at the API terminal if this keeps happening.");
}
