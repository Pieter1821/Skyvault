export type SupabasePublicEnv = {
  url: string;
  publishableKey: string;
};

function isPlaceholder(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    lower.includes("your_project") ||
    lower.includes("your-project") ||
    lower.startsWith("your_anon") ||
    lower.startsWith("your_publishable") ||
    lower.includes("sb_publishable_xxxxxxxx") ||
    lower === "your_anon_or_publishable_key"
  );
}

function readPublishableKey(): string | undefined {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  );
}

export function getSupabaseEnv(): SupabasePublicEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = readPublishableKey();

  if (!url || !publishableKey || isPlaceholder(url) || isPlaceholder(publishableKey)) {
    return null;
  }

  return { url, publishableKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv() !== null;
}

export const SUPABASE_UNAVAILABLE_MESSAGE =
  "Sign-in is temporarily unavailable. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to apps/web/.env.local, then restart the dev server.";

/** Developer-only — never render in the UI. */
export const SUPABASE_ENV_HELP =
  "Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to the project root .env file.";
