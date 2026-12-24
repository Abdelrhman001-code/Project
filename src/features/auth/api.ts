import { APP_ROUTES } from "@/config/app";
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
