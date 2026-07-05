/** Backend origin for server-side fetches and Next.js rewrites. */
export const API_ORIGIN = (process.env.API_URL ?? "http://127.0.0.1:8000").trim();
