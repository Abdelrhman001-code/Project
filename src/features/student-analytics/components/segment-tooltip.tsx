"use client";

import { cn } from "@/lib/utils";
import type { AnalyticsSegment } from "../types";

export function formatStudentCount(count: number): string {
  const safeCount = Number.isFinite(count) ? count : 0;
  return `${safeCount.toLocaleString("en-US")} ${safeCount === 1 ? "student" : "students"}`;
}

export function formatPercentage(percentage: number): string {
  const safePercentage = Number.isFinite(percentage) ? percentage : 0;
  return `${safePercentage.toFixed(1)}%`;
}

interface SegmentTooltipProps {
  segment: AnalyticsSegment | null;
  color: string | null;
  idleLabel?: string;
}

export function SegmentTooltip({
  segment,
  color,
  idleLabel = "Hover or focus a segment, bar, or legend item for details.",
}: SegmentTooltipProps) {
  if (!segment) {
    return (
      <div className="border-border bg-surface-muted/50 text-subtle-foreground flex min-h-14 items-center rounded-md border border-dashed px-3 py-2 text-xs">
        <span>{idleLabel}</span>
      </div>
    );
  }

  return (
    <div
      role="tooltip"
      className="border-border-strong bg-surface-muted flex min-h-14 flex-col justify-center gap-0.5 rounded-md border px-3 py-2 shadow-xs transition-colors"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="size-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: color ?? "var(--primary)" }}
          />
          <span className="text-foreground truncate text-xs font-semibold">
            {segment.label}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs tabular-nums">
          <span className="text-foreground font-semibold">
            {formatStudentCount(segment.count)}
          </span>
          <span className="text-muted-foreground font-medium">
            {formatPercentage(segment.percentage)}
          </span>
        </div>
      </div>
      <p className="text-muted-foreground truncate text-xs">
        {segment.description}
      </p>
    </div>
  );
}

interface SegmentLegendProps {
  segments: ReadonlyArray<AnalyticsSegment>;
  colors: ReadonlyArray<string>;
  activeIndex: number | null;
  onActivate: (index: number | null) => void;
  layout?: "column" | "grid";
  groupLabel: string;
}

export function SegmentLegend({
  segments,
  colors,
  activeIndex,
  onActivate,
  layout = "column",
  groupLabel,
}: SegmentLegendProps) {
  return (
    <ul
      aria-label={`${groupLabel} legend`}
      className={cn(
        "flex flex-col gap-1.5",
        layout === "grid" && "grid grid-cols-1 gap-1.5 sm:grid-cols-2",
      )}
    >
      {segments.map((segment, index) => {
        const isActive = activeIndex === index;
        const isDimmed = activeIndex !== null && !isActive;
        const swatchColor = colors[index] ?? "var(--primary)";

        return (
          <li key={segment.label} className="min-w-0">
            <button
              type="button"
              data-active={isActive ? "true" : "false"}
              aria-label={`${segment.label}: ${formatStudentCount(segment.count)}, ${formatPercentage(segment.percentage)}`}
              onMouseEnter={() => onActivate(index)}
              onMouseLeave={() => onActivate(null)}
              onFocus={() => onActivate(index)}
              onBlur={() => onActivate(null)}
              onClick={() => onActivate(isActive ? null : index)}
              className={cn(
                "focus-visible:ring-ring/30 flex w-full min-w-0 items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition-all outline-none focus-visible:ring-2",
                isActive
                  ? "border-border-strong bg-surface-muted"
                  : "hover:bg-surface-muted/60 border-transparent",
                isDimmed && "opacity-55",
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: swatchColor }}
                />
                <span className="text-foreground truncate font-medium">
                  {segment.label}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2 tabular-nums">
                <span className="text-foreground font-semibold">
                  {segment.count.toLocaleString("en-US")}
                </span>
                <span className="text-muted-foreground w-11 text-right">
                  {formatPercentage(segment.percentage)}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
