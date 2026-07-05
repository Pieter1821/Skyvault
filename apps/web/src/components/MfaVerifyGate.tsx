"use client";

import { useEffect, useState } from "react";
import { MfaChallengeForm } from "@/components/MfaChallengeForm";
import { getAssuranceLevels, needsMfaVerification, type AssuranceLevels } from "@/lib/mfa";

export function MfaVerifyGate({
  children,
  title = "Verify with your authenticator app",
  description = "Enter your 6-digit code to save changes to your account.",
}: {
  children: React.ReactNode;
  title?: string;
  description?: string;
}) {
  const [levels, setLevels] = useState<AssuranceLevels | null>(null);
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    getAssuranceLevels()
      .then((data) => {
        setLevels(data);
        if (!needsMfaVerification(data)) {
          setVerified(true);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return null;
  }

  if (verified || !needsMfaVerification(levels)) {
    return <>{children}</>;
  }

  return (
    <div className="mt-6 rounded-3xl border border-amber-400/20 bg-amber-400/5 p-6">
      <p className="font-medium text-amber-100">{title}</p>
      <p className="mt-2 text-sm leading-7 text-zinc-400">{description}</p>
      <div className="mt-4">
        <MfaChallengeForm onSuccess={() => setVerified(true)} />
      </div>
    </div>
  );
}
