"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { usePrefersReducedMotion } from "../hooks/use-prefers-reduced-motion";
import type { AnalyticsSegment } from "../types";
import { SegmentLegend, SegmentTooltip } from "./segment-tooltip";

interface BarBreakdownCardProps {
  id: string;
  title: string;
  subtitle: string;
  orientation: "vertical" | "horizontal";
  segments: ReadonlyArray<AnalyticsSegment>;
  colors: ReadonlyArray<string>;
  emptyMessage: string;
  delayIndex: number;
}

function truncateAxisLabel(value: string, maxLength = 14): string {
  return value.length > maxLength ? `${value.slice(0, maxLength - 1)}…` : value;
}

export function BarBreakdownCard({
  id,
  title,
  subtitle,
  orientation,
  segments,
  colors,
  emptyMessage,
  delayIndex,
}: BarBreakdownCardProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const activeSegment =
    activeIndex !== null ? (segments[activeIndex] ?? null) : null;
  const activeColor =
    activeIndex !== null ? (colors[activeIndex] ?? null) : null;

  const hasData = segments.length > 0;
  const isHorizontal = orientation === "horizontal";
  const headingId = `${id}-heading`;

  const horizontalHeight = Math.max(200, segments.length * 32 + 24);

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

      {hasData ? (
        <>
          <div
            className="w-full min-w-0"
            style={{ height: isHorizontal ? horizontalHeight : 220 }}
            data-chart-type={isHorizontal ? "horizontal-bar" : "vertical-bar"}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[...segments]}
                layout={isHorizontal ? "vertical" : "horizontal"}
                margin={
                  isHorizontal
                    ? { top: 4, right: 16, left: 4, bottom: 4 }
                    : { top: 8, right: 12, left: -12, bottom: 4 }
                }
              >
                <CartesianGrid
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  vertical={isHorizontal}
                  horizontal={!isHorizontal}
                />
                {isHorizontal ? (
                  <>
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                      axisLine={{ stroke: "var(--border)" }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={108}
                      tickFormatter={(value: string) => truncateAxisLabel(value)}
                      tick={{ fill: "var(--foreground)", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                  </>
                ) : (
                  <>
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "var(--foreground)", fontSize: 11 }}
                      axisLine={{ stroke: "var(--border)" }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                  </>
                )}
                <Bar
                  dataKey="count"
                  radius={isHorizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
                  barSize={isHorizontal ? 20 : 34}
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
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <SegmentLegend
            segments={segments}
            colors={colors}
            activeIndex={activeIndex}
            onActivate={setActiveIndex}
            layout="grid"
            groupLabel={title}
          />

          <SegmentTooltip segment={activeSegment} color={activeColor} />
        </>
      ) : (
        <div className="border-border bg-surface-muted/40 text-muted-foreground flex min-h-44 items-center justify-center rounded-md border border-dashed px-4 text-center text-sm">
          {emptyMessage}
        </div>
      )}
    </motion.section>
  );
}
