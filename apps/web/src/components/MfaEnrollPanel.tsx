"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import {
  enrollTotpFactor,
  listAllTotpFactors,
  unenrollTotpFactor,
  verifyTotpEnrollment,
} from "@/lib/mfa";
import type { Factor } from "@supabase/supabase-js";

type Step = "loading" | "idle" | "enrolling" | "success";

export function MfaEnrollPanel() {
  const [step, setStep] = useState<Step>("loading");
  const [factors, setFactors] = useState<Factor[]>([]);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [message, setMessage] = useState<string | null>(null);

  const refreshFactors = useCallback(async () => {
    setError(null);
    try {
      const totpFactors = await listAllTotpFactors();
      setFactors(totpFactors);
      setStep("idle");
    } catch (err) {
      setError(err);
      setStep("idle");
    }
  }, []);

  useEffect(() => {
    refreshFactors();
  }, [refreshFactors]);

  const verifiedFactors = factors.filter((factor) => factor.status === "verified");
  const canAddMore = verifiedFactors.length < 2;

  async function startEnroll() {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const friendlyName =
        verifiedFactors.length === 0 ? "SkyVault primary" : "SkyVault backup";
      const data = await enrollTotpFactor(friendlyName);
      setFactorId(data.id);
      setQrCode(data.qr_code);
      setSecret(data.secret);
      setCode("");
      setStep("enrolling");
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  async function confirmEnroll(event: FormEvent) {
    event.preventDefault();
    if (!factorId) return;

    setLoading(true);
    setError(null);
    try {
      await verifyTotpEnrollment(factorId, code);
      setMessage("Authenticator app linked. You'll need a code when signing in.");
      setStep("success");
      setQrCode(null);
      setSecret(null);
      setCode("");
      await refreshFactors();
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  async function removeFactor(factorId: string) {
    if (!window.confirm("Remove this authenticator from your account?")) return;

    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      await unenrollTotpFactor(factorId);
      setMessage("Authenticator removed.");
      await refreshFactors();
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  if (step === "loading") {
    return (
      <div className="flex items-center gap-3 text-sm text-zinc-400">
        <LoadingSpinner size="sm" label="Loading MFA" />
        Checking security settings…
      </div>
    );
  }

  return (
    <section className="glass-card mt-8 rounded-3xl p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-300/80">Security</p>
      <h2 className="mt-2 text-xl font-bold">Authenticator app (2FA)</h2>
      <p className="mt-2 text-sm leading-7 text-zinc-400">
        Add Google Authenticator, Authy, 1Password, or any TOTP app for an extra layer of protection
        when you sign in.
      </p>

      {message ? (
        <p className="mt-4 rounded-2xl border border-emerald-400/20 bg-emerald-400/5 px-4 py-3 text-sm text-emerald-200">
          {message}
        </p>
      ) : null}
      {error ? <ErrorBanner error={error} className="mt-4" /> : null}

      {verifiedFactors.length > 0 ? (
        <div className="mt-6 space-y-4">
          {verifiedFactors.map((factor) => (
            <div
              key={factor.id}
              className="rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-5"
            >
              <p className="font-medium text-emerald-100">Authenticator linked</p>
              <p className="mt-2 text-sm text-zinc-300">
                {factor.friendly_name ?? "Authenticator app"}
              </p>
              <button
                type="button"
                onClick={() => removeFactor(factor.id)}
                disabled={loading}
                className="mt-4 rounded-2xl border border-rose-400/30 px-4 py-2 text-sm text-rose-200 hover:bg-rose-400/10 disabled:opacity-50"
              >
                Remove
              </button>
            </div>
          ))}

          {canAddMore ? (
            <p className="text-sm text-zinc-400">
              {verifiedFactors.length === 1
                ? "Add a backup authenticator on another device so you are not locked out."
                : "You can add up to two authenticators (primary + backup)."}
            </p>
          ) : null}

          {canAddMore && step !== "enrolling" ? (
            <button
              type="button"
              onClick={startEnroll}
              disabled={loading}
              className="flex items-center gap-2 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-5 py-3 text-sm font-semibold text-amber-100 hover:bg-amber-400/15 disabled:opacity-50"
            >
              {loading ? <LoadingSpinner size="sm" label="Starting setup" /> : null}
              {loading
                ? "Preparing QR code…"
                : verifiedFactors.length === 0
                  ? "Set up authenticator app"
                  : "Add backup authenticator"}
            </button>
          ) : null}
        </div>
      ) : step === "enrolling" ? (
        <div className="mt-6 space-y-5">
          <p className="text-sm leading-7 text-zinc-300">
            Scan this QR code with your authenticator app, then enter the 6-digit code it shows.
          </p>

          {qrCode ? (
            <div
              className="mx-auto w-fit rounded-2xl bg-white p-4"
              dangerouslySetInnerHTML={{ __html: qrCode }}
            />
          ) : null}

          {secret ? (
            <div className="rounded-2xl border border-white/10 bg-black/40 p-4 text-sm">
              <p className="text-zinc-400">Can't scan? Enter this secret manually:</p>
              <p className="mt-2 break-all font-mono text-amber-200">{secret}</p>
            </div>
          ) : null}

          <form onSubmit={confirmEnroll} className="space-y-4">
            <label className="block text-sm">
              <span className="font-medium text-zinc-300">6-digit code</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                className="mt-2 w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-center text-lg tracking-[0.3em] text-white"
                placeholder="000000"
              />
            </label>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={loading || code.length !== 6}
                className="rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:brightness-110 disabled:opacity-50"
              >
                {loading ? "Verifying…" : "Confirm setup"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep("idle");
                  setQrCode(null);
                  setSecret(null);
                  setFactorId(null);
                  setCode("");
                }}
                className="rounded-2xl border border-white/10 px-5 py-2.5 text-sm text-zinc-300 hover:bg-white/5"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="mt-6">
          <p className="text-sm text-zinc-400">
            Recommended: set up a backup authenticator on a second device once this works.
          </p>
          <button
            type="button"
            onClick={startEnroll}
            disabled={loading}
            className="mt-4 flex items-center gap-2 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-5 py-3 text-sm font-semibold text-amber-100 hover:bg-amber-400/15 disabled:opacity-50"
          >
            {loading ? <LoadingSpinner size="sm" label="Starting setup" /> : null}
            {loading ? "Preparing QR code…" : "Set up authenticator app"}
          </button>
        </div>
      )}
    </section>
  );
}
