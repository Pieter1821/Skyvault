import "server-only";

import { getSupabaseEnv, SUPABASE_UNAVAILABLE_MESSAGE } from "@/lib/supabase/env";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const env = getSupabaseEnv();
  if (!env) {
    throw new Error(SUPABASE_UNAVAILABLE_MESSAGE);
  }

  const cookieStore = await cookies();

  return createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component — middleware handles refresh.
        }
      },
    },
  });
}

export async function getServerAccessToken(): Promise<string | null> {
  if (!getSupabaseEnv()) return null;

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;

  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}
