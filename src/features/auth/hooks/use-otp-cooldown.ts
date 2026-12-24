"use client";

import { useCallback, useEffect, useState } from "react";
import { AUTH_CONFIG } from "@/config/app";

function getRemainingSeconds(cooldownEndsAt: number | null, now: number): number {
  if (!cooldownEndsAt) return 0;
  return Math.max(0, Math.ceil((cooldownEndsAt - now) / 1000));
}

export function useOtpCooldown(
  externalCooldownEndsAt: number | null = null,
  durationSeconds: number = AUTH_CONFIG.otpResendCooldownSeconds,
) {
  const [localEndsAt, setLocalEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());

  const activeEndsAt =
    localEndsAt !== null ? localEndsAt : externalCooldownEndsAt;
  const cooldownSeconds = getRemainingSeconds(activeEndsAt, now);
  const isCoolingDown = cooldownSeconds > 0;

  useEffect(() => {
    if (!activeEndsAt || !isCoolingDown) {
      return;
    }

    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 250);

    return () => {
      window.clearInterval(timer);
    };
  }, [activeEndsAt, isCoolingDown]);

  const startCooldown = useCallback(
    (endsAt?: number) => {
      const current = Date.now();
      const target = endsAt ?? current + durationSeconds * 1000;
      setNow(current);
      setLocalEndsAt(target > current ? target : null);
      return target;
    },
    [durationSeconds],
  );

  const resetCooldown = useCallback(() => {
    setNow(Date.now());
    setLocalEndsAt(null);
  }, []);

  return {
    cooldownEndsAt: activeEndsAt,
    cooldownSeconds,
    isCoolingDown,
    startCooldown,
    resetCooldown,
  };
}
