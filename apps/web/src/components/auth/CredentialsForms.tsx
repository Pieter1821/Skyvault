"use client";

import { FormEvent, useState } from "react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { authCallbackUrl } from "@/lib/app-url";
import { createClient } from "@/lib/supabase/client";

const inputClassName =
  "mt-2 w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-white";

const submitClassName =
  "flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-4 py-3 font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-60";

export function SignInForm({
  onSuccess,
  onSwitchToSignUp,
}: {
  onSuccess: () => void;
  onSwitchToSignUp?: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;
      onSuccess();
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {error ? <ErrorBanner error={error} className="mt-4" /> : null}
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-sm">
          <span className="font-medium text-zinc-300">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClassName}
            placeholder="you@example.com"
          />
        </label>
        <label className="block text-sm">
          <span className="font-medium text-zinc-300">Password</span>
          <input
            type="password"
            required
            minLength={6}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClassName}
            placeholder="Your password"
          />
        </label>
        <button type="submit" disabled={loading} className={submitClassName}>
          {loading ? <LoadingSpinner size="sm" label="Signing in" /> : null}
          {loading ? "Just a sec…" : "Sign in"}
        </button>
      </form>
      {onSwitchToSignUp ? (
        <p className="mt-6 text-center text-sm text-zinc-400">
          No account yet?{" "}
          <button
            type="button"
            onClick={onSwitchToSignUp}
            className="font-semibold text-amber-200 hover:text-amber-100"
          >
            Sign up free
          </button>
        </p>
      ) : null}
    </>
  );
}

export function SignUpForm({
  next,
  onSuccess,
  onSwitchToSignIn,
}: {
  next: string;
  onSuccess: (message: string) => void;
  onSwitchToSignIn?: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: authCallbackUrl(next, window.location.origin),
        },
      });
      if (signUpError) throw signUpError;
      onSuccess("Check your email to confirm your account, then sign in.");
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {error ? <ErrorBanner error={error} className="mt-4" /> : null}
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-sm">
          <span className="font-medium text-zinc-300">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClassName}
            placeholder="you@example.com"
          />
        </label>
        <label className="block text-sm">
          <span className="font-medium text-zinc-300">Password</span>
          <input
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClassName}
            placeholder="At least 6 characters"
          />
        </label>
        <button type="submit" disabled={loading} className={submitClassName}>
          {loading ? <LoadingSpinner size="sm" label="Creating account" /> : null}
          {loading ? "Just a sec…" : "Create account"}
        </button>
      </form>
      {onSwitchToSignIn ? (
        <p className="mt-6 text-center text-sm text-zinc-400">
          Already have an account?{" "}
          <button
            type="button"
            onClick={onSwitchToSignIn}
            className="font-semibold text-amber-200 hover:text-amber-100"
          >
            Sign in
          </button>
        </p>
      ) : null}
    </>
  );
}
