"use client";

import { useCallback, useRef, useState } from "react";
import { OTPInput, REGEXP_ONLY_DIGITS, type SlotProps } from "input-otp";
import { ArrowLeft, Loader2, MailCheck, RefreshCw } from "lucide-react";
import { AUTH_CONFIG } from "@/config/app";
import { cn } from "@/lib/utils";
import { otpCodeSchema } from "../schema";
import type { AuthError, AuthMode } from "../types";
import { AuthAlert } from "./auth-alert";

interface OtpVerificationStepProps {
  email: string;
  source: AuthMode;
  error: AuthError | null;
  onClearError: () => void;
  onVerify: (code: string) => Promise<boolean>;
  onResend: () => Promise<boolean>;
  onChangeEmail: () => void;
  isVerifying: boolean;
  isResending: boolean;
  cooldownSeconds: number;
  isCelebrating: boolean;
}

function OtpSlot({ char, hasFakeCaret, isActive, isError }: SlotProps & { isError: boolean }) {
  return (
    <div
      className={cn(
        "border-border bg-surface text-foreground relative flex h-12 w-full min-w-0 flex-1 items-center justify-center rounded-sm border text-lg font-semibold tabular-nums transition-colors",
        isActive && "border-ring ring-ring/15 z-10 ring-2",
        isError && "border-danger",
        isError && isActive && "ring-danger/15",
      )}
    >
      {char ?? ""}
      {hasFakeCaret ? (
        <span
          aria-hidden="true"
          className="bg-foreground animate-caret-blink pointer-events-none h-5 w-px"
        />
      ) : null}
    </div>
  );
}

export function OtpVerificationStep({
  email,
  source,
  error,
  onClearError,
  onVerify,
  onResend,
  onChangeEmail,
  isVerifying,
  isResending,
  cooldownSeconds,
  isCelebrating,
}: OtpVerificationStepProps) {
  const [code, setCode] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const lastSubmittedRef = useRef<string | null>(null);

  const isCoolingDown = cooldownSeconds > 0;
  const isBusy = isVerifying || isResending || isCelebrating;

  const submitCode = useCallback(
    async (candidate: string) => {
      const parsed = otpCodeSchema.safeParse(candidate);
      if (!parsed.success || isBusy) return;
      if (lastSubmittedRef.current === parsed.data) return;
      lastSubmittedRef.current = parsed.data;

      const succeeded = await onVerify(parsed.data);
      if (!succeeded) {
        setCode("");
        lastSubmittedRef.current = null;
        window.requestAnimationFrame(() => {
          inputRef.current?.focus();
        });
      }
    },
    [isBusy, onVerify],
  );

  const handleChange = (nextValue: string) => {
    const digitsOnly = nextValue.replace(/\D/g, "").slice(0, AUTH_CONFIG.otpLength);
    setCode(digitsOnly);
    if (error && digitsOnly.length > 0) {
      onClearError();
    }
    if (digitsOnly.length < AUTH_CONFIG.otpLength) {
      lastSubmittedRef.current = null;
    }
  };

  const handleResendClick = async () => {
    const resent = await onResend();
    if (resent) {
      setCode("");
      lastSubmittedRef.current = null;
      window.requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2 text-center">
        <div className="border-border bg-surface-muted text-foreground mx-auto flex size-10 items-center justify-center rounded-md border">
          <MailCheck className="size-5" aria-hidden="true" />
        </div>
        <h2 className="text-foreground text-lg font-semibold leading-6 tracking-tight">
          Check your email
        </h2>
        <p className="text-muted-foreground text-sm leading-5">
          Enter the {AUTH_CONFIG.otpLength}-digit verification code sent to{" "}
          <span className="text-foreground font-medium break-all">{email}</span>
        </p>
      </div>

      {source === "sign-in" && !error && !isCelebrating ? (
        <AuthAlert
          variant="info"
          message="Your email isn't verified yet. Enter your code or request a fresh one below."
        />
      ) : null}

      {error ? (
        <AuthAlert variant="error" message={error.message} />
      ) : null}

      <div className="space-y-2.5">
        <label htmlFor="otp-code-input" className="sr-only">
          {AUTH_CONFIG.otpLength}-digit verification code
        </label>
        <OTPInput
          ref={inputRef}
          id="otp-code-input"
          value={code}
          onChange={handleChange}
          onComplete={submitCode}
          maxLength={AUTH_CONFIG.otpLength}
          pattern={REGEXP_ONLY_DIGITS}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          disabled={isBusy}
          aria-invalid={Boolean(error)}
          aria-describedby="otp-helper-text"
          containerClassName="group flex items-center justify-center gap-2"
          render={({ slots }) => (
            <div className="flex w-full items-center gap-2">
              {slots.map((slot, idx) => (
                <OtpSlot key={idx} {...slot} isError={Boolean(error)} />
              ))}
            </div>
          )}
        />

        <div
          id="otp-helper-text"
          aria-live="polite"
          className="text-muted-foreground flex min-h-5 items-center justify-center gap-1.5 text-center text-xs leading-4"
        >
          {isVerifying ? (
            <>
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              <span>Verifying code...</span>
            </>
          ) : isCelebrating ? (
            <span className="text-success font-medium">
              Verified! Opening your workspace...
            </span>
          ) : (
            <span>The code verifies automatically once all 6 digits are entered.</span>
          )}
        </div>
      </div>

      <div className="border-border flex flex-col gap-2 border-t pt-4">
        <button
          type="button"
          onClick={handleResendClick}
          disabled={isCoolingDown || isBusy}
          className="border-border bg-surface text-foreground hover:bg-surface-muted focus-visible:ring-ring/20 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isResending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Sending new code...</span>
            </>
          ) : isCoolingDown ? (
            <span>Resend code in {cooldownSeconds}s</span>
          ) : (
            <>
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>Resend code</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onChangeEmail}
          disabled={isVerifying || isCelebrating}
          className="text-muted-foreground hover:text-foreground hover:bg-surface-muted focus-visible:ring-ring/20 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Change email</span>
        </button>
      </div>
    </div>
  );
}
