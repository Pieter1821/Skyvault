"use client";

import { getSupabaseEnv, SUPABASE_UNAVAILABLE_MESSAGE } from "@/lib/supabase/env";
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  const env = getSupabaseEnv();
  if (!env) {
    throw new Error(SUPABASE_UNAVAILABLE_MESSAGE);
  }

  return createBrowserClient(env.url, env.publishableKey);
}

export async function getAccessToken(): Promise<string | null> {
  if (!getSupabaseEnv()) return null;

  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}
