"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { signInSchema } from "../schema";
import type { AuthError, SignInInput } from "../types";
import { AuthAlert } from "./auth-alert";
import { PasswordField } from "./password-field";

interface SignInFormProps {
  defaultEmail: string;
  onEmailChange: (email: string) => void;
  onSubmit: (input: SignInInput) => Promise<boolean>;
  isSubmitting: boolean;
  disabled?: boolean;
  error: AuthError | null;
}

export function SignInForm({
  defaultEmail,
  onEmailChange,
  onSubmit,
  isSubmitting,
  disabled = false,
  error,
}: SignInFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    mode: "onTouched",
    defaultValues: {
      email: defaultEmail,
      password: "",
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
          htmlFor="sign-in-email"
          className="text-foreground block text-sm font-medium leading-5"
        >
          Email
        </label>
        <input
          id="sign-in-email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          disabled={isDisabled}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "sign-in-email-error" : undefined}
          className={cn(
            "border-border bg-surface text-foreground placeholder:text-subtle-foreground focus-visible:border-ring focus-visible:ring-ring/15 flex h-10 w-full rounded-md border px-3 text-sm transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50",
            errors.email &&
              "border-danger focus-visible:border-danger focus-visible:ring-danger/15",
          )}
          {...emailRegistration}
        />
        {errors.email ? (
          <p
            id="sign-in-email-error"
            role="alert"
            className="text-danger text-xs leading-4"
          >
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <PasswordField
        id="sign-in-password"
        label="Password"
        autoComplete="current-password"
        placeholder="Enter your password"
        disabled={isDisabled}
        error={errors.password?.message}
        {...register("password")}
      />

      <button
        type="submit"
        disabled={isDisabled}
        className="bg-primary text-primary-foreground hover:bg-primary-hover focus-visible:ring-ring/30 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            <span>Signing in...</span>
          </>
        ) : (
          "Sign in"
        )}
      </button>
    </form>
  );
}
