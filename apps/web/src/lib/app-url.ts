/** Public site origin for auth redirect URLs (no trailing slash). */
export function getAppOrigin(fallback?: string): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  if (configured) return configured;
  if (fallback) return fallback.replace(/\/$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return "http://localhost:3000";
}

export function authCallbackUrl(next = "/", origin?: string): string {
  return `${getAppOrigin(origin)}/auth/callback?next=${encodeURIComponent(next)}`;
}
