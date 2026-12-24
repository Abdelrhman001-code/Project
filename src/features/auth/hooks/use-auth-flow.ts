"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { APP_ROUTES, AUTH_CONFIG } from "@/config/app";
import {
  resendSignupOtp,
  signIn,
  signInWithGoogle,
  signUp,
  verifySignupOtp,
} from "../api";
import { parseQueryOAuthError } from "../errors";
import type {
  AuthError,
  AuthMode,
  AuthStep,
  PendingOtpState,
  SignInInput,
  SignUpInput,
} from "../types";
import { useOtpCooldown } from "./use-otp-cooldown";

const pendingOtpListeners = new Set<() => void>();

function subscribePendingOtp(listener: () => void): () => void {
  pendingOtpListeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === AUTH_CONFIG.pendingOtpStorageKey) {
      listener();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    pendingOtpListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getPendingOtpSnapshot(): string | null {
  try {
    return window.sessionStorage.getItem(AUTH_CONFIG.pendingOtpStorageKey);
  } catch {
    return null;
  }
}

function getPendingOtpServerSnapshot(): string | null {
  return null;
}

function parsePendingOtp(raw: string | null): PendingOtpState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PendingOtpState>;
    if (
      typeof parsed.email !== "string" ||
      !parsed.email.trim() ||
      typeof parsed.cooldownEndsAt !== "number"
    ) {
      return null;
    }
    return {
      email: parsed.email,
      cooldownEndsAt: parsed.cooldownEndsAt,
      source: parsed.source === "sign-in" ? "sign-in" : "sign-up",
    };
  } catch {
    return null;
  }
}

function writePendingOtp(state: PendingOtpState | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!state) {
      window.sessionStorage.removeItem(AUTH_CONFIG.pendingOtpStorageKey);
    } else {
      window.sessionStorage.setItem(
        AUTH_CONFIG.pendingOtpStorageKey,
        JSON.stringify(state),
      );
    }
  } catch {
    // Ignore storage access errors (e.g. private browsing restrictions).
  }
  pendingOtpListeners.forEach((listener) => listener());
}

export function useAuthFlow(initialOAuthError?: string | null) {
  const router = useRouter();
  const pendingOtpRaw = useSyncExternalStore(
    subscribePendingOtp,
    getPendingOtpSnapshot,
    getPendingOtpServerSnapshot,
  );
  const pendingOtp = useMemo(
    () => parsePendingOtp(pendingOtpRaw),
    [pendingOtpRaw],
  );

  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [sharedEmail, setSharedEmail] = useState("");
  const [formError, setFormError] = useState<AuthError | null>(() =>
    parseQueryOAuthError(initialOAuthError),
  );
  const [otpError, setOtpError] = useState<AuthError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isResendingOtp, setIsResendingOtp] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [githubDialogOpen, setGithubDialogOpen] = useState(false);

  const navigationTimerRef = useRef<number | null>(null);
  const cooldown = useOtpCooldown(pendingOtp?.cooldownEndsAt ?? null);

  const step: AuthStep = pendingOtp ? "otp" : "credentials";
  const otpEmail = pendingOtp?.email ?? "";
  const otpSource: AuthMode = pendingOtp?.source ?? "sign-up";

  const clearNavigationTimer = useCallback(() => {
    if (navigationTimerRef.current !== null) {
      window.clearTimeout(navigationTimerRef.current);
      navigationTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearNavigationTimer();
    };
  }, [clearNavigationTimer]);

  const navigateToDashboard = useCallback(() => {
    router.replace(APP_ROUTES.dashboard);
    router.refresh();
  }, [router]);

  const celebrateAndRedirect = useCallback(() => {
    writePendingOtp(null);
    setIsCelebrating(true);
    clearNavigationTimer();
    navigationTimerRef.current = window.setTimeout(() => {
      navigateToDashboard();
    }, AUTH_CONFIG.celebrationDurationMs);
  }, [clearNavigationTimer, navigateToDashboard]);

  const enterOtpStep = useCallback(
    (email: string, source: AuthMode, startTimer: boolean) => {
      const endsAt = startTimer
        ? Date.now() + AUTH_CONFIG.otpResendCooldownSeconds * 1000
        : 0;
      setSharedEmail(email);
      setFormError(null);
      setOtpError(null);
      if (startTimer) {
        cooldown.startCooldown(endsAt);
      } else {
        cooldown.resetCooldown();
      }
      writePendingOtp({ email, cooldownEndsAt: endsAt, source });
    },
    [cooldown],
  );

  const handleModeChange = useCallback((nextMode: AuthMode) => {
    setMode(nextMode);
    setFormError(null);
    setOtpError(null);
  }, []);

  const handleSignIn = useCallback(
    async (input: SignInInput) => {
      setFormError(null);
      setIsSubmitting(true);
      setSharedEmail(input.email.trim());

      try {
        const result = await signIn(input);
        if (!result.ok) {
          setFormError(result.error);
          return false;
        }
        if (result.data.next === "otp") {
          enterOtpStep(result.data.email, "sign-in", false);
          toast.info("Verify your email address to continue.");
          return true;
        }
        celebrateAndRedirect();
        return true;
      } finally {
        setIsSubmitting(false);
      }
    },
    [celebrateAndRedirect, enterOtpStep],
  );

  const handleSignUp = useCallback(
    async (input: SignUpInput) => {
      setFormError(null);
      setIsSubmitting(true);
      setSharedEmail(input.email.trim());

      try {
        const result = await signUp(input);
        if (!result.ok) {
          setFormError(result.error);
          return false;
        }
        enterOtpStep(result.data.email, "sign-up", true);
        toast.success("We sent a 6-digit verification code to your email.");
        return true;
      } finally {
        setIsSubmitting(false);
      }
    },
    [enterOtpStep],
  );

  const handleVerifyOtp = useCallback(
    async (code: string) => {
      if (isVerifyingOtp || isCelebrating || !otpEmail) {
        return false;
      }
      setOtpError(null);
      setIsVerifyingOtp(true);

      try {
        const result = await verifySignupOtp(otpEmail, code);
        if (!result.ok) {
          setOtpError(result.error);
          return false;
        }
        celebrateAndRedirect();
        return true;
      } finally {
        setIsVerifyingOtp(false);
      }
    },
    [celebrateAndRedirect, isCelebrating, isVerifyingOtp, otpEmail],
  );

  const handleResendOtp = useCallback(async () => {
    if (isResendingOtp || cooldown.isCoolingDown || !otpEmail) {
      return false;
    }
    setOtpError(null);
    setIsResendingOtp(true);

    try {
      const result = await resendSignupOtp(otpEmail);
      if (!result.ok) {
        setOtpError(result.error);
        return false;
      }
      const endsAt = cooldown.startCooldown();
      writePendingOtp({
        email: otpEmail,
        cooldownEndsAt: endsAt,
        source: otpSource,
      });
      toast.success("A new verification code has been sent.");
      return true;
    } finally {
      setIsResendingOtp(false);
    }
  }, [cooldown, isResendingOtp, otpEmail, otpSource]);

  const handleChangeEmail = useCallback(() => {
    if (pendingOtp?.email) {
      setSharedEmail(pendingOtp.email);
    }
    if (pendingOtp?.source) {
      setMode(pendingOtp.source);
    }
    writePendingOtp(null);
    cooldown.resetCooldown();
    setOtpError(null);
    setFormError(null);
  }, [cooldown, pendingOtp]);

  const handleGoogleSignIn = useCallback(async () => {
    if (isGoogleLoading || isSubmitting || isCelebrating) return;
    setFormError(null);
    setIsGoogleLoading(true);

    try {
      const result = await signInWithGoogle();
      if (!result.ok) {
        setFormError(result.error);
        setIsGoogleLoading(false);
      }
    } catch {
      setIsGoogleLoading(false);
    }
  }, [isCelebrating, isGoogleLoading, isSubmitting]);

  return {
    mode,
    step,
    sharedEmail,
    setSharedEmail,
    otpEmail,
    otpSource,
    formError,
    otpError,
    setOtpError,
    isSubmitting,
    isVerifyingOtp,
    isResendingOtp,
    isGoogleLoading,
    isCelebrating,
    githubDialogOpen,
    setGithubDialogOpen,
    cooldownSeconds: cooldown.cooldownSeconds,
    isCoolingDown: cooldown.isCoolingDown,
    handleModeChange,
    handleSignIn,
    handleSignUp,
    handleVerifyOtp,
    handleResendOtp,
    handleChangeEmail,
    handleGoogleSignIn,
    navigateToDashboard,
  };
}
