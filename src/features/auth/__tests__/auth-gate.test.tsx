import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AUTH_CONFIG } from "@/config/app";
import { AuthGate } from "../components/auth-gate";

const mockReplace = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mockReplace,
    refresh: mockRefresh,
  }),
}));

const mockApi = {
  signUp: vi.fn(),
  signIn: vi.fn(),
  verifySignupOtp: vi.fn(),
  resendSignupOtp: vi.fn(),
  signInWithGoogle: vi.fn(),
};

vi.mock("../api", () => ({
  signUp: (...args: unknown[]) => mockApi.signUp(...args),
  signIn: (...args: unknown[]) => mockApi.signIn(...args),
  verifySignupOtp: (...args: unknown[]) => mockApi.verifySignupOtp(...args),
  resendSignupOtp: (...args: unknown[]) => mockApi.resendSignupOtp(...args),
  signInWithGoogle: (...args: unknown[]) => mockApi.signInWithGoogle(...args),
}));

describe("AuthGate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
  });

  it("preserves typed email when switching between sign-in and create account", async () => {
    const user = userEvent.setup();
    render(<AuthGate />);

    const signInEmail = screen.getByLabelText(/^email$/i);
    await user.type(signInEmail, "nadia@example.com");

    await user.click(screen.getByRole("tab", { name: /create account/i }));

    expect(screen.getByLabelText(/^email$/i)).toHaveValue("nadia@example.com");
  });

  it("opens GitHub availability modal without making any OAuth call", async () => {
    const user = userEvent.setup();
    render(<AuthGate />);

    await user.click(screen.getByRole("button", { name: /github/i }));

    expect(
      screen.getByRole("dialog", { name: /github sign-in unavailable/i }),
    ).toBeInTheDocument();
    expect(mockApi.signInWithGoogle).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /got it/i }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("validates sign-up fields inline before submitting", async () => {
    const user = userEvent.setup();
    render(<AuthGate />);

    await user.click(screen.getByRole("tab", { name: /create account/i }));
    await user.type(screen.getByLabelText(/full name/i), "N");
    await user.type(screen.getByLabelText(/^email$/i), "bad-email");
    await user.type(screen.getByLabelText(/^password$/i), "short");
    await user.type(screen.getByLabelText(/^confirm password$/i), "different");

    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(mockApi.signUp).not.toHaveBeenCalled();
    expect(
      await screen.findByText(/name must be at least 2 characters/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/enter a valid email address/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/password must be at least 8 characters/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
  });

  it("advances to OTP step on sign-up and disables resend during 60s cooldown", async () => {
    const user = userEvent.setup();
    mockApi.signUp.mockResolvedValue({
      ok: true,
      data: { next: "otp", email: "nadia@example.com" },
    });

    render(<AuthGate />);

    await user.click(screen.getByRole("tab", { name: /create account/i }));
    await user.type(screen.getByLabelText(/full name/i), "Nadia Hassan");
    await user.type(screen.getByLabelText(/^email$/i), "nadia@example.com");
    await user.type(screen.getByLabelText(/^password$/i), "Password123");
    await user.type(screen.getByLabelText(/^confirm password$/i), "Password123");

    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/check your email/i)).toBeInTheDocument();
    const resendBtn = screen.getByRole("button", { name: /resend code in/i });
    expect(resendBtn).toBeDisabled();
  });

  it("auto-submits 6 digits and stays on OTP step when code is invalid", async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem(
      AUTH_CONFIG.pendingOtpStorageKey,
      JSON.stringify({
        email: "nadia@example.com",
        cooldownEndsAt: Date.now() - 1000,
        source: "sign-up",
      }),
    );

    mockApi.verifySignupOtp.mockResolvedValue({
      ok: false,
      error: {
        code: "invalid_otp",
        message: "That verification code is incorrect. Please check and try again.",
      },
    });

    render(<AuthGate />);

    const otpInput = await screen.findByLabelText(/6-digit verification code/i);
    await user.type(otpInput, "654321");

    await waitFor(() => {
      expect(mockApi.verifySignupOtp).toHaveBeenCalledWith(
        "nadia@example.com",
        "654321",
      );
    });
    expect(
      await screen.findByText(/that verification code is incorrect/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/check your email/i)).toBeInTheDocument();
  });

  it("celebrates and redirects after valid OTP verification", async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem(
      AUTH_CONFIG.pendingOtpStorageKey,
      JSON.stringify({
        email: "nadia@example.com",
        cooldownEndsAt: Date.now() + 60_000,
        source: "sign-up",
      }),
    );

    mockApi.verifySignupOtp.mockResolvedValue({ ok: true, data: undefined });

    render(<AuthGate />);

    const otpInput = await screen.findByLabelText(/6-digit verification code/i);
    await user.type(otpInput, "123456");

    expect(await screen.findByText(/welcome aboard/i)).toBeInTheDocument();
    await waitFor(
      () => {
        expect(mockReplace).toHaveBeenCalledWith("/dashboard");
      },
      { timeout: AUTH_CONFIG.celebrationDurationMs + 1000 },
    );
  });

  it("starts Google sign-in when clicking the Google button", async () => {
    const user = userEvent.setup();
    mockApi.signInWithGoogle.mockResolvedValue({ ok: true, data: undefined });

    render(<AuthGate />);

    await user.click(screen.getByRole("button", { name: /google/i }));
    expect(mockApi.signInWithGoogle).toHaveBeenCalledTimes(1);
  });
});
