"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { AUTH_CONFIG } from "@/config/app";
import { cn } from "@/lib/utils";
import { signUpSchema } from "../schema";
import type { AuthError, SignUpInput } from "../types";
import { AuthAlert } from "./auth-alert";
import { PasswordField } from "./password-field";

interface SignUpFormProps {
  defaultEmail: string;
  onEmailChange: (email: string) => void;
  onSubmit: (input: SignUpInput) => Promise<boolean>;
  isSubmitting: boolean;
  disabled?: boolean;
  error: AuthError | null;
}

export function SignUpForm({
  defaultEmail,
  onEmailChange,
  onSubmit,
  isSubmitting,
  disabled = false,
  error,
}: SignUpFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    mode: "onTouched",
    defaultValues: {
      name: "",
      email: defaultEmail,
      password: "",
      confirmPassword: "",
    },
  });

  const emailRegistration = register("email", {
    onChange: (event) => {
      onEmailChange(event.target.value);
    },
  });

  const isDisabled = isSubmitting || disabled;

  return (
    <form
      onSubmit={handleSubmit(async (values) => {
        await onSubmit(values);
      })}
      noValidate
      className="space-y-4"
    >
      {error ? <AuthAlert variant="error" message={error.message} /> : null}

      <div className="space-y-1.5">
        <label
          htmlFor="sign-up-name"
          className="text-foreground block text-sm font-medium leading-5"
        >
          Full name
        </label>
        <input
          id="sign-up-name"
          type="text"
          autoComplete="name"
          placeholder="Nadia Hassan"
          disabled={isDisabled}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "sign-up-name-error" : undefined}
          className={cn(
            "border-border bg-surface text-foreground placeholder:text-subtle-foreground focus-visible:border-ring focus-visible:ring-ring/15 flex h-10 w-full rounded-md border px-3 text-sm transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50",
            errors.name &&
              "border-danger focus-visible:border-danger focus-visible:ring-danger/15",
          )}
          {...register("name")}
        />
        {errors.name ? (
          <p
            id="sign-up-name-error"
            role="alert"
            className="text-danger text-xs leading-4"
          >
            {errors.name.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="sign-up-email"
          className="text-foreground block text-sm font-medium leading-5"
        >
          Email
        </label>
        <input
          id="sign-up-email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          disabled={isDisabled}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "sign-up-email-error" : undefined}
          className={cn(
            "border-border bg-surface text-foreground placeholder:text-subtle-foreground focus-visible:border-ring focus-visible:ring-ring/15 flex h-10 w-full rounded-md border px-3 text-sm transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50",
            errors.email &&
              "border-danger focus-visible:border-danger focus-visible:ring-danger/15",
          )}
          {...emailRegistration}
        />
        {errors.email ? (
          <p
            id="sign-up-email-error"
            role="alert"
            className="text-danger text-xs leading-4"
          >
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <PasswordField
        id="sign-up-password"
        label="Password"
        autoComplete="new-password"
        placeholder="Create a password"
        hint={`At least ${AUTH_CONFIG.passwordMinLength} characters.`}
        disabled={isDisabled}
        error={errors.password?.message}
        {...register("password")}
      />

      <PasswordField
        id="sign-up-confirm-password"
        label="Confirm password"
        autoComplete="new-password"
        placeholder="Re-enter your password"
        disabled={isDisabled}
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />

      <button
        type="submit"
        disabled={isDisabled}
        className="bg-primary text-primary-foreground hover:bg-primary-hover focus-visible:ring-ring/30 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            <span>Creating account...</span>
          </>
        ) : (
          "Create account"
        )}
      </button>
    </form>
  );
}
