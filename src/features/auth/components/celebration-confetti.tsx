"use client";

import { motion, useReducedMotion } from "motion/react";

interface ConfettiStrip {
  id: string;
  side: "left" | "right";
  offsetPct: number;
  width: number;
  height: number;
  color: string;
  delay: number;
  duration: number;
  driftX: number;
  rotateStart: number;
  rotateEnd: number;
}

const PAPER_COLORS = [
  "#e11d48",
  "#d97706",
  "#059669",
  "#0284c7",
  "#f59e0b",
  "#14b8a6",
  "#ea580c",
  "#65a30d",
] as const;

function buildSideStrips(side: "left" | "right"): ConfettiStrip[] {
  const count = 20;
  const dir = side === "left" ? 1 : -1;

  return Array.from({ length: count }, (_, index) => {
    const spread = (index * 37) % 100;
    const offsetPct = 1 + (spread / 100) * 16;
    const isLong = index % 3 === 0;
    const width = isLong ? 6 : 8;
    const height = isLong ? 16 : 10;
    const delay = (index % 10) * 0.055;
    const duration = 1.15 + (index % 5) * 0.14;
    const driftX = dir * (24 + ((index * 19) % 72));
    const rotateStart = (index * 43) % 360;
    const rotateEnd = rotateStart + dir * (260 + (index % 4) * 90);

    return {
      id: `${side}-${index}`,
      side,
      offsetPct,
      width,
      height,
      color: PAPER_COLORS[(index + (side === "right" ? 3 : 0)) % PAPER_COLORS.length],
      delay,
      duration,
      driftX,
      rotateStart,
      rotateEnd,
    };
  });
}

const ALL_STRIPS: ConfettiStrip[] = [
  ...buildSideStrips("left"),
  ...buildSideStrips("right"),
];

export function CelebrationConfetti() {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {ALL_STRIPS.map((strip) => (
        <motion.span
          key={strip.id}
          initial={{
            y: "-10vh",
            x: 0,
            rotate: strip.rotateStart,
            opacity: 0,
          }}
          animate={{
            y: "105vh",
            x: [0, strip.driftX * 0.55, strip.driftX, strip.driftX * 0.7],
            rotate: strip.rotateEnd,
            opacity: [0, 1, 1, 0.9, 0],
          }}
          transition={{
            duration: strip.duration,
            delay: strip.delay,
            ease: [0.22, 0.61, 0.36, 1],
          }}
          style={{
            position: "fixed",
            top: 0,
            [strip.side]: `${strip.offsetPct}vw`,
            width: strip.width,
            height: strip.height,
            backgroundColor: strip.color,
            borderRadius: "2px",
          }}
        />
      ))}
    </div>
  );
}
