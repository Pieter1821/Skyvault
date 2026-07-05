"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { MfaChallengeForm } from "@/components/MfaChallengeForm";
import { AuthBrowseLink, AuthMessage, AuthShell } from "@/components/auth/AuthShell";
import { SignInForm, SignUpForm } from "@/components/auth/CredentialsForms";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { getAssuranceLevels, needsMfaVerification } from "@/lib/mfa";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup";

function AuthFlowInner({ defaultMode }: { defaultMode: AuthMode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/";
  const callbackError = searchParams.get("error");

  const [mode, setMode] = useState<AuthMode>(defaultMode);
  const [step, setStep] = useState<"credentials" | "mfa">("credentials");
  const [message, setMessage] = useState<string | null>(null);

  async function finishSignIn() {
    const levels = await getAssuranceLevels();
    if (needsMfaVerification(levels)) {
      setStep("mfa");
      return;
    }
    router.push(next);
    router.refresh();
  }

  function handleMfaSuccess() {
    router.push(next);
    router.refresh();
  }

  function handleMfaCancel() {
    const supabase = createClient();
    void supabase.auth.signOut();
    setStep("credentials");
    setMessage(null);
  }

  if (step === "mfa") {
    return (
      <AuthShell
        title="Two-factor check"
        description="Your account uses an authenticator app. Enter the current 6-digit code to finish signing in."
        footer={<AuthBrowseLink />}
      >
        <div className="mt-6">
          <MfaChallengeForm onSuccess={handleMfaSuccess} onCancel={handleMfaCancel} />
        </div>
      </AuthShell>
    );
  }

  const isSignUp = mode === "signup";

  return (
    <AuthShell
      title={isSignUp ? "Create your account" : "Welcome back"}
      description={
        isSignUp
          ? "Sign up free — save your home coordinates and pick up where you left off on any device."
          : "Sign in to save your location and keep your sky-watching setup synced."
      }
      footer={<AuthBrowseLink />}
    >
      {callbackError ? (
        <AuthMessage tone="warning">Sign-in link expired or failed. Try again below.</AuthMessage>
      ) : null}
      {message ? <AuthMessage tone="success">{message}</AuthMessage> : null}

      {isSignUp ? (
        <SignUpForm
          next={next}
          onSuccess={(successMessage) => {
            setMessage(successMessage);
            setMode("signin");
          }}
          onSwitchToSignIn={() => {
            setMode("signin");
            setMessage(null);
          }}
        />
      ) : (
        <SignInForm
          onSuccess={() => void finishSignIn()}
          onSwitchToSignUp={() => {
            setMode("signup");
            setMessage(null);
          }}
        />
      )}
    </AuthShell>
  );
}

export function AuthFlow({ defaultMode }: { defaultMode: AuthMode }) {
  return (
    <Suspense
      fallback={
        <div className="page-shell flex min-h-screen items-center justify-center">
          <LoadingSpinner label="Loading" />
        </div>
      }
    >
      <AuthFlowInner defaultMode={defaultMode} />
    </Suspense>
  );
}
