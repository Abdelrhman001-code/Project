import { describe, expect, it } from "vitest";
import { mapAuthError, parseQueryOAuthError } from "../errors";

describe("auth error mapping", () => {
  it("never exposes raw backend error text", () => {
    const raw = {
      code: "invalid_credentials",
      message: "INTERNAL SQL DETAIL: user row missing",
    };
    const mapped = mapAuthError(raw, "sign-in");
    expect(mapped.code).toBe("invalid_credentials");
    expect(mapped.message).not.toContain("INTERNAL SQL");
    expect(mapped.message).toBe("Invalid email or password. Please try again.");
  });

  it("maps expired OTP separately from invalid OTP", () => {
    expect(mapAuthError({ code: "otp_expired" }, "verify-otp").code).toBe(
      "expired_otp",
    );
    expect(
      mapAuthError({ status: 403, message: "Token invalid" }, "verify-otp")
        .code,
    ).toBe("invalid_otp");
  });

  it("maps rate limit errors across status and codes", () => {
    expect(mapAuthError({ status: 429 }, "sign-up").code).toBe("rate_limited");
    expect(
      mapAuthError({ code: "over_email_send_rate_limit" }, "resend-otp").code,
    ).toBe("rate_limited");
  });

  it("maps weak password and network failures", () => {
    expect(mapAuthError({ code: "weak_password" }, "sign-up").code).toBe(
      "weak_password",
    );
    expect(
      mapAuthError(new TypeError("Failed to fetch"), "sign-in").code,
    ).toBe("network");
  });

  it("maps oauth query params safely", () => {
    expect(parseQueryOAuthError(null)).toBeNull();
    expect(parseQueryOAuthError("oauth_cancelled")?.code).toBe(
      "oauth_cancelled",
    );
    expect(parseQueryOAuthError("oauth_callback_failed")?.code).toBe(
      "oauth_callback_failed",
    );
    expect(parseQueryOAuthError("unexpected_raw_value")?.message).not.toContain(
      "unexpected_raw_value",
    );
  });
});
