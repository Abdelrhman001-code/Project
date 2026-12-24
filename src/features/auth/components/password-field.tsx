"use client";

import { forwardRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface PasswordFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
}

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField({ id, label, error, hint, className, ...props }, ref) {
    const [isVisible, setIsVisible] = useState(false);
    const errorId = error ? `${id}-error` : undefined;
    const hintId = !error && hint ? `${id}-hint` : undefined;
    const describedBy = errorId ?? hintId;

    return (
      <div className="space-y-1.5">
        <label
          htmlFor={id}
          className="text-foreground block text-sm font-medium leading-5"
        >
          {label}
        </label>
        <div className="relative">
          <input
            ref={ref}
            id={id}
            type={isVisible ? "text" : "password"}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            className={cn(
              "border-border bg-surface text-foreground placeholder:text-subtle-foreground focus-visible:border-ring focus-visible:ring-ring/15 flex h-10 w-full rounded-md border pr-10 pl-3 text-sm transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50",
              error &&
                "border-danger focus-visible:border-danger focus-visible:ring-danger/15",
              className,
            )}
            {...props}
          />
          <button
            type="button"
            onClick={() => setIsVisible((prev) => !prev)}
            aria-label={isVisible ? `Hide ${label}` : `Show ${label}`}
            aria-pressed={isVisible}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/30 absolute top-1/2 right-1.5 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-sm transition-colors outline-none focus-visible:ring-2"
          >
            {isVisible ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
        {error ? (
          <p id={errorId} role="alert" className="text-danger text-xs leading-4">
            {error}
          </p>
        ) : hint ? (
          <p id={hintId} className="text-muted-foreground text-xs leading-4">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);
