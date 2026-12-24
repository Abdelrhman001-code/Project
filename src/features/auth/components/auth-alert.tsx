import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface AuthAlertProps {
  variant: "error" | "success" | "info";
  message: string;
  className?: string;
}

const VARIANT_STYLES = {
  error: "border-danger-border bg-danger-surface text-danger",
  success: "border-success-border bg-success-surface text-success",
  info: "border-info-border bg-info-surface text-info",
} as const;

export function AuthAlert({ variant, message, className }: AuthAlertProps) {
  const Icon =
    variant === "error"
      ? AlertCircle
      : variant === "success"
        ? CheckCircle2
        : Info;

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      aria-live={variant === "error" ? "assertive" : "polite"}
      className={cn(
        "flex items-start gap-2.5 rounded-md border px-3 py-2.5 text-sm leading-5",
        VARIANT_STYLES[variant],
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
