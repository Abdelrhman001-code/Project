import { APP_ROUTES, AUTH_CONFIG } from "@/config/app";
import { createClient } from "@/lib/supabase/client";
import {
  isEmailNotConfirmedError,
  isExistingUserError,
  mapAuthError,
} from "./errors";
import type {
  AuthResult,
  SignInInput,
  SignInOutcome,
  SignUpInput,
  SignUpOutcome,
} from "./types";

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function clearPendingOtpState(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(AUTH_CONFIG.pendingOtpStorageKey);
  } catch {
    // Ignore storage access errors (e.g. private browsing restrictions).
  }
}

export async function signUp(
  input: SignUpInput,
): Promise<AuthResult<SignUpOutcome>> {
  const email = normalizeEmail(input.email);
  const name = input.name.trim();

  try {
    const supabase = createClient();
    const { error } = await supabase.auth.signUp({
      email,
      password: input.password,
      options: {
        data: { name },
      },
    });

    if (error) {
      // Match Supabase's "Prevent email enumeration" behavior even if an
      // instance returns an explicit existing-account error code.
      if (isExistingUserError(error)) {
        return { ok: true, data: { next: "otp", email } };
      }
      return { ok: false, error: mapAuthError(error, "sign-up") };
    }

    return { ok: true, data: { next: "otp", email } };
  } catch (error) {
    return { ok: false, error: mapAuthError(error, "sign-up") };
  }
}

export async function signIn(
  input: SignInInput,
): Promise<AuthResult<SignInOutcome>> {
  const email = normalizeEmail(input.email);

  try {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: input.password,
    });

    if (error) {
      if (isEmailNotConfirmedError(error)) {
        return { ok: true, data: { next: "otp", email } };
      }
      return { ok: false, error: mapAuthError(error, "sign-in") };
    }

    return { ok: true, data: { next: "dashboard" } };
  } catch (error) {
    return { ok: false, error: mapAuthError(error, "sign-in") };
  }
}

export async function verifySignupOtp(
  email: string,
  code: string,
): Promise<AuthResult<void>> {
  try {
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({
      email: normalizeEmail(email),
      token: code.trim(),
      type: "signup",
    });

    if (error) {
      return { ok: false, error: mapAuthError(error, "verify-otp") };
    }

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: mapAuthError(error, "verify-otp") };
  }
}

export async function resendSignupOtp(
  email: string,
): Promise<AuthResult<void>> {
  try {
    const supabase = createClient();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: normalizeEmail(email),
    });

    if (error) {
      return { ok: false, error: mapAuthError(error, "resend-otp") };
    }

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: mapAuthError(error, "resend-otp") };
  }
}

export async function signInWithGoogle(): Promise<AuthResult<void>> {
  try {
    const supabase = createClient();
    const redirectTo = `${window.location.origin}${APP_ROUTES.authCallback}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });

    if (error) {
      return { ok: false, error: mapAuthError(error, "google-oauth") };
    }

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: mapAuthError(error, "google-oauth") };
  }
}

export async function signOut(): Promise<AuthResult<void>> {
  try {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      return {
        ok: false,
        error: {
          code: "unknown",
          message: "We couldn't sign you out. Please try again.",
        },
      };
    }

    clearPendingOtpState();
    return { ok: true, data: undefined };
  } catch {
    return {
      ok: false,
      error: {
        code: "network",
        message: "Unable to reach the server. Check your connection and try again.",
      },
    };
  }
}

export async function deleteAccount(): Promise<
  AuthResult<void> & { status?: number }
> {
  try {
    const response = await fetch(APP_ROUTES.deleteAccount, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });

    if (response.status === 401) {
      return {
        ok: false,
        status: 401,
        error: {
          code: "invalid_credentials",
          message: "Your session has expired. Please sign in again.",
        },
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        error: {
          code: "unknown",
          message: "We couldn't delete your account. Please try again.",
        },
      };
    }

    // Best-effort local cleanup so browser cookies and cached auth state are cleared.
    try {
      const supabase = createClient();
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      // Account is already deleted on the server.
    }

    clearPendingOtpState();
    return { ok: true, data: undefined };
  } catch {
    return {
      ok: false,
      error: {
        code: "network",
        message: "Unable to reach the server. Check your connection and try again.",
      },
    };
  }
}
