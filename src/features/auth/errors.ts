import type { AuthError, AuthErrorCode } from "./types";

type AuthErrorContext =
  | "sign-in"
  | "sign-up"
  | "verify-otp"
  | "resend-otp"
  | "google-oauth";

interface ErrorLike {
  code?: unknown;
  status?: unknown;
  name?: unknown;
  message?: unknown;
}

const MESSAGES: Record<AuthErrorCode, string> = {
  invalid_credentials: "Invalid email or password. Please try again.",
  invalid_otp: "That verification code is incorrect. Please check and try again.",
  expired_otp: "This verification code has expired. Request a new code below.",
  weak_password: "Please choose a stronger password with at least 8 characters.",
  rate_limited: "Too many attempts. Please wait a moment and try again.",
  network: "Unable to reach the server. Check your connection and try again.",
  oauth_unavailable:
    "Google sign-in is currently unavailable. Please use email instead.",
  oauth_cancelled: "Google sign-in was cancelled. You can try again anytime.",
  oauth_callback_failed:
    "We couldn't finish signing you in with Google. Please try again.",
  unknown: "Something went wrong. Please try again.",
};

export function getAuthErrorMessage(code: AuthErrorCode): string {
  return MESSAGES[code];
}

export function createAuthError(code: AuthErrorCode): AuthError {
  return { code, message: MESSAGES[code] };
}

function getErrorCode(error: unknown): string {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as ErrorLike).code;
    return typeof code === "string" ? code.toLowerCase() : "";
  }
  return "";
}

function getErrorStatus(error: unknown): number | null {
  if (typeof error === "object" && error !== null && "status" in error) {
    const status = (error as ErrorLike).status;
    return typeof status === "number" ? status : null;
  }
  return null;
}

function isNetworkFailure(error: unknown): boolean {
  if (error instanceof TypeError) {
    return true;
  }
  const status = getErrorStatus(error);
  if (status === 0) {
    return true;
  }
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = String((error as ErrorLike).message).toLowerCase();
    return (
      message.includes("failed to fetch") ||
      message.includes("networkerror") ||
      message.includes("network request failed")
    );
  }
  return false;
}

function isLowerMessageMatch(error: unknown, pattern: string): boolean {
  if (typeof error === "object" && error !== null && "message" in error) {
    return String((error as ErrorLike).message).toLowerCase().includes(pattern);
  }
  return false;
}

export function isEmailNotConfirmedError(error: unknown): boolean {
  const code = getErrorCode(error);
  return (
    code === "email_not_confirmed" ||
    isLowerMessageMatch(error, "email not confirmed")
  );
}

export function isExistingUserError(error: unknown): boolean {
  const code = getErrorCode(error);
  return (
    code === "user_already_exists" ||
    code === "email_exists" ||
    isLowerMessageMatch(error, "already registered")
  );
}

export function mapAuthError(
  error: unknown,
  context: AuthErrorContext,
): AuthError {
  if (isNetworkFailure(error)) {
    return createAuthError("network");
  }

  const code = getErrorCode(error);
  const status = getErrorStatus(error);

  if (
    status === 429 ||
    code === "over_request_rate_limit" ||
    code === "over_email_send_rate_limit" ||
    code === "over_sms_send_rate_limit"
  ) {
    return createAuthError("rate_limited");
  }

  if (context === "sign-in") {
    if (
      code === "invalid_credentials" ||
      code === "user_not_found" ||
      status === 400
    ) {
      return createAuthError("invalid_credentials");
    }
    return createAuthError("unknown");
  }

  if (context === "sign-up") {
    if (code === "weak_password" || isLowerMessageMatch(error, "weak password")) {
      return createAuthError("weak_password");
    }
    return createAuthError("unknown");
  }

  if (context === "verify-otp") {
    if (
      code === "otp_expired" ||
      isLowerMessageMatch(error, "expired")
    ) {
      return createAuthError("expired_otp");
    }
    if (
      code === "otp_disabled" ||
      code === "invalid_credentials" ||
      status === 400 ||
      status === 401 ||
      status === 403
    ) {
      return createAuthError("invalid_otp");
    }
    return createAuthError("unknown");
  }

  if (context === "google-oauth") {
    if (code === "provider_disabled" || code === "validation_failed") {
      return createAuthError("oauth_unavailable");
    }
    return createAuthError("oauth_unavailable");
  }

  return createAuthError("unknown");
}

export function parseQueryOAuthError(
  param: string | null | undefined,
): AuthError | null {
  if (!param) return null;
  if (param === "oauth_cancelled") {
    return createAuthError("oauth_cancelled");
  }
  if (param === "oauth_callback_failed") {
    return createAuthError("oauth_callback_failed");
  }
  return createAuthError("oauth_callback_failed");
}
