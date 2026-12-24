import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  resendSignupOtp,
  signIn,
  signInWithGoogle,
  signUp,
  verifySignupOtp,
} from "../api";

const mockAuth = {
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  verifyOtp: vi.fn(),
  resend: vi.fn(),
  signInWithOAuth: vi.fn(),
};

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: mockAuth }),
}));

describe("auth api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("signs up with trimmed name in user metadata and moves to OTP", async () => {
    mockAuth.signUp.mockResolvedValue({ data: { user: {} }, error: null });

    const result = await signUp({
      name: "  Omar Ali  ",
      email: "  Omar@Example.com ",
      password: "Password123",
      confirmPassword: "Password123",
    });

    expect(mockAuth.signUp).toHaveBeenCalledWith({
      email: "omar@example.com",
      password: "Password123",
      options: { data: { name: "Omar Ali" } },
    });
    expect(result).toEqual({
      ok: true,
      data: { next: "otp", email: "omar@example.com" },
    });
  });

  it("prevents email enumeration if signUp reports existing account", async () => {
    mockAuth.signUp.mockResolvedValue({
      data: { user: null },
      error: { code: "user_already_exists", message: "User already registered" },
    });

    const result = await signUp({
      name: "Omar",
      email: "omar@example.com",
      password: "Password123",
      confirmPassword: "Password123",
    });

    expect(result).toEqual({
      ok: true,
      data: { next: "otp", email: "omar@example.com" },
    });
  });

  it("routes unconfirmed sign-in to the OTP step", async () => {
    mockAuth.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { code: "email_not_confirmed", message: "Email not confirmed" },
    });

    const result = await signIn({
      email: "USER@Example.com",
      password: "Password123",
    });

    expect(result).toEqual({
      ok: true,
      data: { next: "otp", email: "user@example.com" },
    });
  });

  it("returns generic error on invalid sign-in credentials", async () => {
    mockAuth.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { code: "invalid_credentials", message: "Invalid login" },
    });

    const result = await signIn({
      email: "user@example.com",
      password: "wrong",
    });

    expect(result).toEqual({
      ok: false,
      error: {
        code: "invalid_credentials",
        message: "Invalid email or password. Please try again.",
      },
    });
  });

  it("verifies and resends signup OTP codes", async () => {
    mockAuth.verifyOtp.mockResolvedValue({ error: null });
    mockAuth.resend.mockResolvedValue({ error: null });

    expect(await verifySignupOtp(" User@Example.com ", "123456")).toEqual({
      ok: true,
      data: undefined,
    });
    expect(mockAuth.verifyOtp).toHaveBeenCalledWith({
      email: "user@example.com",
      token: "123456",
      type: "signup",
    });

    expect(await resendSignupOtp(" User@Example.com ")).toEqual({
      ok: true,
      data: undefined,
    });
    expect(mockAuth.resend).toHaveBeenCalledWith({
      type: "signup",
      email: "user@example.com",
    });
  });

  it("starts Google OAuth redirecting to /api/auth/callback", async () => {
    mockAuth.signInWithOAuth.mockResolvedValue({ error: null });

    const result = await signInWithGoogle();

    expect(result).toEqual({ ok: true, data: undefined });
    expect(mockAuth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/api/auth/callback` },
    });
  });
});
