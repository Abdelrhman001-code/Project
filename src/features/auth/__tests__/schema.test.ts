import { describe, expect, it } from "vitest";
import {
  emailSchema,
  nameSchema,
  otpCodeSchema,
  passwordSchema,
  signInSchema,
  signUpSchema,
} from "../schema";

describe("auth validation schemas", () => {
  it("validates and trims names between 2 and 100 characters", () => {
    expect(nameSchema.parse("  Nadia Hassan  ")).toBe("Nadia Hassan");
    expect(nameSchema.safeParse(" ").success).toBe(false);
    expect(nameSchema.safeParse("A").success).toBe(false);
    expect(nameSchema.safeParse("x".repeat(101)).success).toBe(false);
  });

  it("validates email addresses", () => {
    expect(emailSchema.parse("  user@example.com ")).toBe("user@example.com");
    expect(emailSchema.safeParse("").success).toBe(false);
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
  });

  it("requires password >= 8 characters for sign-up", () => {
    expect(passwordSchema.safeParse("short").success).toBe(false);
    expect(passwordSchema.safeParse("12345678").success).toBe(true);
  });

  it("requires matching confirmPassword on sign-up", () => {
    const mismatch = signUpSchema.safeParse({
      name: "Nadia",
      email: "nadia@example.com",
      password: "Password123",
      confirmPassword: "Password456",
    });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(mismatch.error.issues[0]?.path).toEqual(["confirmPassword"]);
    }
  });

  it("allows sign-in with email and any non-empty password", () => {
    expect(
      signInSchema.safeParse({ email: "user@example.com", password: "pw" })
        .success,
    ).toBe(true);
    expect(
      signInSchema.safeParse({ email: "user@example.com", password: "" })
        .success,
    ).toBe(false);
  });

  it("accepts only exactly 6 digits for OTP codes", () => {
    expect(otpCodeSchema.safeParse("123456").success).toBe(true);
    expect(otpCodeSchema.safeParse("12345").success).toBe(false);
    expect(otpCodeSchema.safeParse("1234567").success).toBe(false);
    expect(otpCodeSchema.safeParse("12ab56").success).toBe(false);
  });
});
