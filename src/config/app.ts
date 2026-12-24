export const APP_ROUTES = {
  home: "/",
  login: "/login",
  dashboard: "/dashboard",
  authCallback: "/api/auth/callback",
} as const;

export const AUTH_CONFIG = {
  nameMinLength: 2,
  nameMaxLength: 100,
  passwordMinLength: 8,
  otpLength: 6,
  otpResendCooldownSeconds: 60,
  celebrationDurationMs: 1600,
  pendingOtpStorageKey: "auth.pending_otp",
} as const;
