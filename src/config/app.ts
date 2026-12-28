export const APP_ROUTES = {
  home: "/",
  login: "/login",
  dashboard: "/dashboard",
  analytics: "/analytics",
  authCallback: "/api/auth/callback",
  deleteAccount: "/api/account/delete",
} as const;

export const APP_NAV_ITEMS = [
  {
    id: "dashboard",
    label: "Dashboard",
    href: APP_ROUTES.dashboard,
  },
  {
    id: "analytics",
    label: "Analytics",
    href: APP_ROUTES.analytics,
  },
] as const;

export type AppNavItem = (typeof APP_NAV_ITEMS)[number];

export const AUTH_CONFIG = {
  nameMinLength: 2,
  nameMaxLength: 100,
  passwordMinLength: 8,
  otpLength: 6,
  otpResendCooldownSeconds: 60,
  celebrationDurationMs: 1600,
  pendingOtpStorageKey: "auth.pending_otp",
} as const;
