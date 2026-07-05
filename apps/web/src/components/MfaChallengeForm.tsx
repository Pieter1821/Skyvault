"use client";

import { FormEvent, useEffect, useState } from "react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { listVerifiedTotpFactors, verifyTotpLogin } from "@/lib/mfa";
import type { Factor } from "@supabase/supabase-js";

export function MfaChallengeForm({
  onSuccess,
  onCancel,
}: {
  onSuccess: () => void;
  onCancel?: () => void;
}) {
  const [factors, setFactors] = useState<Factor[]>([]);
  const [loadingFactors, setLoadingFactors] = useState(true);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    listVerifiedTotpFactors()
      .then(setFactors)
      .catch(setError)
      .finally(() => setLoadingFactors(false));
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const factor = factors[0];
    if (!factor) return;

    setLoading(true);
    setError(null);
    try {
      await verifyTotpLogin(factor.id, code);
      onSuccess();
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  if (loadingFactors) {
    return (
      <div className="flex items-center justify-center gap-3 py-8 text-sm text-zinc-400">
        <LoadingSpinner size="sm" label="Loading MFA" />
        Loading authenticator…
      </div>
    );
  }

  if (!factors.length) {
    return (
      <p className="rounded-2xl border border-amber-400/20 bg-amber-400/5 px-4 py-3 text-sm text-amber-100">
        No authenticator found on this account. Sign in again or contact support.
      </p>
    );
  }

  return (
    <div>
      <p className="text-sm leading-7 text-zinc-400">
        Open your authenticator app and enter the 6-digit code for SkyVault.
      </p>

      {error ? <ErrorBanner error={error} className="mt-4" /> : null}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-sm">
          <span className="font-medium text-zinc-300">Authentication code</span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            autoFocus
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
            className="mt-2 w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-center text-lg tracking-[0.3em] text-white"
            placeholder="000000"
          />
        </label>

        <button
          type="submit"
          disabled={loading || code.length !== 6}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-4 py-3 font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-60"
        >
          {loading ? <LoadingSpinner size="sm" label="Verifying code" /> : null}
          {loading ? "Verifying…" : "Verify and continue"}
        </button>

        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="w-full rounded-2xl border border-white/10 px-4 py-2.5 text-sm text-zinc-400 hover:bg-white/5"
          >
            Back to sign in
          </button>
        ) : null}
      </form>
    </div>
  );
}
