"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { usePrefersReducedMotion } from "../hooks/use-prefers-reduced-motion";
import type { AnalyticsSegment } from "../types";
import { CountUpNumber } from "./count-up-number";
import {
  formatPercentage,
  SegmentLegend,
  SegmentTooltip,
} from "./segment-tooltip";

interface DonutBreakdownCardProps {
  id: string;
  title: string;
  subtitle: string;
  totalStudents: number;
  segments: ReadonlyArray<AnalyticsSegment>;
  colors: ReadonlyArray<string>;
  delayIndex: number;
}

const EMPTY_RING_DATA = [{ label: "No data", count: 1 }];

export function DonutBreakdownCard({
  id,
  title,
  subtitle,
  totalStudents,
  segments,
  colors,
  delayIndex,
}: DonutBreakdownCardProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const activeSegment =
    activeIndex !== null ? (segments[activeIndex] ?? null) : null;
  const activeColor =
    activeIndex !== null ? (colors[activeIndex] ?? null) : null;

  const hasNonZeroData = totalStudents > 0 && segments.some((s) => s.count > 0);
  const headingId = `${id}-heading`;

  return (
    <motion.section
      aria-labelledby={headingId}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { duration: 0.4, delay: delayIndex * 0.08, ease: [0.22, 1, 0.36, 1] }
      }
      className="border-border bg-surface flex min-w-0 flex-col gap-4 rounded-lg border p-5"
    >
      <div className="flex flex-col gap-0.5">
        <h2
          id={headingId}
          className="text-foreground text-base leading-6 font-semibold tracking-tight"
        >
          {title}
        </h2>
        <p className="text-muted-foreground text-xs leading-4">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[190px_minmax(0,1fr)]">
        <div
          className="relative mx-auto h-44 w-44 shrink-0"
          data-chart-type="donut"
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              {hasNonZeroData ? (
                <Pie
                  data={[...segments]}
                  dataKey="count"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={78}
                  paddingAngle={2}
                  stroke="var(--surface)"
                  strokeWidth={2}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={750}
                  animationEasing="ease-out"
                  onMouseEnter={(_, index) => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                >
                  {segments.map((segment, index) => {
                    const isActive = activeIndex === index;
                    const isDimmed = activeIndex !== null && !isActive;

                    return (
                      <Cell
                        key={segment.label}
                        fill={colors[index] ?? "var(--primary)"}
                        fillOpacity={isDimmed ? 0.3 : 1}
                        style={{
                          cursor: "pointer",
                          transition: "fill-opacity 150ms ease",
                        }}
                      />
                    );
                  })}
                </Pie>
              ) : (
                <Pie
                  data={EMPTY_RING_DATA}
                  dataKey="count"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={78}
                  stroke="none"
                  isAnimationActive={false}
                >
                  <Cell fill="var(--surface-hover)" />
                </Pie>
              )}
            </PieChart>
          </ResponsiveContainer>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            {activeSegment ? (
              <>
                <span className="text-foreground text-xl leading-6 font-semibold tabular-nums">
                  {activeSegment.count.toLocaleString("en-US")}
                </span>
                <span className="text-muted-foreground mt-0.5 text-[11px] font-medium tabular-nums">
                  {formatPercentage(activeSegment.percentage)}
                </span>
                <span className="text-subtle-foreground mt-0.5 max-w-full truncate text-[11px]">
                  {activeSegment.label}
                </span>
              </>
            ) : (
              <>
                <CountUpNumber
                  value={totalStudents}
                  className="text-foreground text-xl leading-6 font-semibold tabular-nums"
                />
                <span className="text-muted-foreground mt-0.5 text-[11px] font-medium">
                  Total
                </span>
              </>
            )}
          </div>
        </div>

        <SegmentLegend
          segments={segments}
          colors={colors}
          activeIndex={activeIndex}
          onActivate={setActiveIndex}
          layout="column"
          groupLabel={title}
        />
      </div>

      <SegmentTooltip segment={activeSegment} color={activeColor} />
    </motion.section>
  );
}
