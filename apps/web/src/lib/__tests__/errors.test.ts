import { describe, expect, it } from "vitest";

import { ApiError, getErrorDisplay, isRetryableError } from "@/lib/errors";

describe("getErrorDisplay", () => {
  it("maps ApiError codes to friendly titles", () => {
    const error = new ApiError("Sign in to save your settings.", 401, "auth_required", "Use the login page.");
    expect(getErrorDisplay(error)).toEqual({
      title: "Sign in required",
      message: "Sign in to save your settings.",
      hint: "Use the login page.",
    });
  });

  it("treats network TypeError as connection problem", () => {
    const error = new TypeError("Failed to fetch");
    const display = getErrorDisplay(error);
    expect(display.title).toBe("Connection problem");
    expect(display.message).toContain("Could not reach");
  });
});

describe("isRetryableError", () => {
  it("retries server and rate-limit errors", () => {
    expect(isRetryableError(new ApiError("x", 503, "database_error"))).toBe(true);
    expect(isRetryableError(new ApiError("x", 429, "rate_limit"))).toBe(true);
    expect(isRetryableError(new ApiError("x", 401, "auth_required"))).toBe(false);
  });
});
