"use client";

import { createClient } from "@/lib/supabase/client";
import type { Factor } from "@supabase/supabase-js";

export type AssuranceLevels = {
  currentLevel: string | null;
  nextLevel: string | null;
};

export type TotpEnrollData = {
  id: string;
  qr_code: string | null;
  secret: string | null;
};

export function needsMfaVerification(levels: AssuranceLevels | null): boolean {
  if (!levels?.currentLevel || !levels?.nextLevel) return false;
  return levels.currentLevel !== levels.nextLevel;
}

export async function getAssuranceLevels(): Promise<AssuranceLevels | null> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) throw error;
  return data;
}

export async function listVerifiedTotpFactors(): Promise<Factor[]> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw error;
  return (data.totp ?? []).filter((factor) => factor.status === "verified");
}

export async function listAllTotpFactors(): Promise<Factor[]> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw error;
  return data.totp ?? [];
}

export async function enrollTotpFactor(friendlyName = "Authenticator app"): Promise<TotpEnrollData> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName,
  });
  if (error) throw error;
  if (!data) throw new Error("Could not start authenticator setup.");

  return {
    id: data.id,
    qr_code: data.totp?.qr_code ?? null,
    secret: data.totp?.secret ?? null,
  };
}

export async function verifyTotpEnrollment(factorId: string, code: string): Promise<void> {
  const supabase = createClient();
  const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId });
  if (challengeError) throw challengeError;
  if (!challenge) throw new Error("Could not start verification.");

  const { error: verifyError } = await supabase.auth.mfa.verify({
    factorId,
    challengeId: challenge.id,
    code: code.trim(),
  });
  if (verifyError) throw verifyError;
}

export async function verifyTotpLogin(factorId: string, code: string): Promise<void> {
  await verifyTotpEnrollment(factorId, code);
}

export async function unenrollTotpFactor(factorId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) throw error;
}

export async function assertReadyForSensitiveAction(): Promise<void> {
  const levels = await getAssuranceLevels();
  if (needsMfaVerification(levels)) {
    throw new Error("Enter your authenticator code to continue. Complete two-factor sign-in first.");
  }
}
