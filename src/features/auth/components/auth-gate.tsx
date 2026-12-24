"use client";

import { Tabs } from "radix-ui";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { useAuthFlow } from "../hooks/use-auth-flow";
import type { AuthMode } from "../types";
import { CelebrationConfetti } from "./celebration-confetti";
import { GithubUnavailableDialog } from "./github-unavailable-dialog";
import { OAuthProviders } from "./oauth-providers";
import { OtpVerificationStep } from "./otp-verification-step";
import { SignInForm } from "./sign-in-form";
import { SignUpForm } from "./sign-up-form";

interface AuthGateProps {
  initialOAuthError?: string | null;
}

export function AuthGate({ initialOAuthError }: AuthGateProps) {
  const flow = useAuthFlow(initialOAuthError);

  const isAuthDisabled =
    flow.isSubmitting || flow.isGoogleLoading || flow.isCelebrating;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-8 sm:py-12">
      {flow.isCelebrating ? <CelebrationConfetti /> : null}

      <div className="w-full max-w-[420px] space-y-6">
        <header className="space-y-2 text-center">
          <div className="text-foreground inline-flex items-center gap-2 text-sm font-semibold tracking-tight">
            <span className="border-border bg-surface flex size-7 items-center justify-center rounded-md border">
              <ShieldCheck className="size-4" aria-hidden="true" />
            </span>
            <span>Project Execute</span>
          </div>
          <h1 className="text-foreground text-2xl font-semibold leading-8 tracking-tight">
            {flow.isCelebrating
              ? "Welcome aboard"
              : flow.step === "otp"
                ? "Verify your account"
                : flow.mode === "sign-in"
                  ? "Sign in to your account"
                  : "Create your account"}
          </h1>
          <p className="text-muted-foreground text-sm leading-5">
            {flow.isCelebrating
              ? "Taking you to your dashboard now."
              : flow.step === "otp"
                ? "One quick step to confirm your email address."
                : flow.mode === "sign-in"
                  ? "Enter your email and password to continue."
                  : "Start with your details and confirm your email with a 6-digit code."}
          </p>
        </header>

        <section
          aria-label="Authentication"
          className="border-border bg-surface rounded-lg border p-5 sm:p-6"
        >
          {flow.isCelebrating ? (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-col items-center gap-3 py-6 text-center"
            >
              <div className="border-success-border bg-success-surface text-success flex size-11 items-center justify-center rounded-full border">
                <CheckCircle2 className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-foreground text-sm font-semibold">
                  You&apos;re signed in
                </p>
                <p className="text-muted-foreground text-xs leading-4">
                  Redirecting to your dashboard...
                </p>
              </div>
              <button
                type="button"
                onClick={flow.navigateToDashboard}
                className="text-foreground border-border hover:bg-surface-muted focus-visible:ring-ring/20 mt-1 inline-flex h-8 items-center justify-center rounded-md border px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2"
              >
                Continue now
              </button>
            </div>
          ) : flow.step === "otp" ? (
            <OtpVerificationStep
              email={flow.otpEmail}
              source={flow.otpSource}
              error={flow.otpError}
              onClearError={() => flow.setOtpError(null)}
              onVerify={flow.handleVerifyOtp}
              onResend={flow.handleResendOtp}
              onChangeEmail={flow.handleChangeEmail}
              isVerifying={flow.isVerifyingOtp}
              isResending={flow.isResendingOtp}
              cooldownSeconds={flow.cooldownSeconds}
              isCelebrating={flow.isCelebrating}
            />
          ) : (
            <div className="space-y-5">
              <Tabs.Root
                value={flow.mode}
                onValueChange={(value) =>
                  flow.handleModeChange(value as AuthMode)
                }
              >
                <Tabs.List
                  aria-label="Choose authentication mode"
                  className="bg-surface-muted border-border grid grid-cols-2 rounded-md border p-1"
                >
                  <Tabs.Trigger
                    value="sign-in"
                    disabled={isAuthDisabled}
                    className="text-muted-foreground data-[state=active]:bg-surface data-[state=active]:text-foreground data-[state=active]:border-border focus-visible:ring-ring/20 inline-flex h-8 items-center justify-center rounded-sm border border-transparent text-sm font-medium transition-colors outline-none focus-visible:ring-2 disabled:opacity-50"
                  >
                    Sign in
                  </Tabs.Trigger>
                  <Tabs.Trigger
                    value="sign-up"
                    disabled={isAuthDisabled}
                    className="text-muted-foreground data-[state=active]:bg-surface data-[state=active]:text-foreground data-[state=active]:border-border focus-visible:ring-ring/20 inline-flex h-8 items-center justify-center rounded-sm border border-transparent text-sm font-medium transition-colors outline-none focus-visible:ring-2 disabled:opacity-50"
                  >
                    Create account
                  </Tabs.Trigger>
                </Tabs.List>

                <Tabs.Content value="sign-in" className="mt-5 outline-none">
                  <SignInForm
                    defaultEmail={flow.sharedEmail}
                    onEmailChange={flow.setSharedEmail}
                    onSubmit={flow.handleSignIn}
                    isSubmitting={flow.isSubmitting}
                    disabled={flow.isGoogleLoading}
                    error={flow.formError}
                  />
                </Tabs.Content>

                <Tabs.Content value="sign-up" className="mt-5 outline-none">
                  <SignUpForm
                    defaultEmail={flow.sharedEmail}
                    onEmailChange={flow.setSharedEmail}
                    onSubmit={flow.handleSignUp}
                    isSubmitting={flow.isSubmitting}
                    disabled={flow.isGoogleLoading}
                    error={flow.formError}
                  />
                </Tabs.Content>
              </Tabs.Root>

              <OAuthProviders
                onGoogleClick={flow.handleGoogleSignIn}
                onGithubClick={() => flow.setGithubDialogOpen(true)}
                isGoogleLoading={flow.isGoogleLoading}
                disabled={flow.isSubmitting}
              />
            </div>
          )}
        </section>

        <footer className="text-muted-foreground text-center text-xs leading-4">
          Protected access &middot; Email verification required
        </footer>
      </div>

      <GithubUnavailableDialog
        open={flow.githubDialogOpen}
        onOpenChange={flow.setGithubDialogOpen}
      />
    </main>
  );
}
