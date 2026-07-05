import { afterEach, describe, expect, it } from "vitest";

import { authCallbackUrl, getAppOrigin } from "@/lib/app-url";

const ORIGINAL_APP_URL = process.env.NEXT_PUBLIC_APP_URL;

afterEach(() => {
  if (ORIGINAL_APP_URL === undefined) {
    delete process.env.NEXT_PUBLIC_APP_URL;
  } else {
    process.env.NEXT_PUBLIC_APP_URL = ORIGINAL_APP_URL;
  }
});

describe("getAppOrigin", () => {
  it("uses NEXT_PUBLIC_APP_URL when set", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://skyvault-live.vercel.app/";
    expect(getAppOrigin()).toBe("https://skyvault-live.vercel.app");
  });

  it("falls back to the provided origin", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    expect(getAppOrigin("https://preview.vercel.app")).toBe("https://preview.vercel.app");
  });

  it("defaults to localhost on the server", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    expect(getAppOrigin()).toBe("http://localhost:3000");
  });
});

describe("authCallbackUrl", () => {
  it("builds the callback URL with next path", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://skyvault-live.vercel.app";
    expect(authCallbackUrl("/settings")).toBe(
      "https://skyvault-live.vercel.app/auth/callback?next=%2Fsettings",
    );
  });
});
