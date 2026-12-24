export type AuthMode = "sign-in" | "sign-up";

export type AuthStep = "credentials" | "otp";

export interface SignInInput {
  email: string;
  password: string;
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface VerifyOtpInput {
  email: string;
  code: string;
}

export type AuthErrorCode =
  | "invalid_credentials"
  | "invalid_otp"
  | "expired_otp"
  | "weak_password"
  | "rate_limited"
  | "network"
  | "oauth_unavailable"
  | "oauth_cancelled"
  | "oauth_callback_failed"
  | "unknown";

export interface AuthError {
  code: AuthErrorCode;
  message: string;
}

export type AuthResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: AuthError };

export type SignInOutcome =
  | { next: "dashboard" }
  | { next: "otp"; email: string };

export interface SignUpOutcome {
  next: "otp";
  email: string;
}

export interface PendingOtpState {
  email: string;
  cooldownEndsAt: number;
  source: AuthMode;
}
