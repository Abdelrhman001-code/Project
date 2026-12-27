"use client";

import { AlertCircle, Inbox, RotateCw, Users } from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import { usePrefersReducedMotion } from "../hooks/use-prefers-reduced-motion";
import { useStudentAnalytics } from "../hooks/use-student-analytics";
import type { AnalyticsSegment } from "../types";
import { BarBreakdownCard } from "./bar-breakdown-card";
import { CountUpNumber } from "./count-up-number";
import { DonutBreakdownCard } from "./donut-breakdown-card";

const STATUS_COLORS = [
  "var(--success)",
  "var(--subtle-foreground)",
  "var(--border-strong)",
] as const;

const BALANCE_COLORS = [
  "var(--info)",
  "var(--success)",
  "var(--primary)",
  "var(--muted-foreground)",
  "var(--border-strong)",
] as const;

const GENDER_COLORS = [
  "var(--info)",
  "var(--primary)",
  "var(--border-strong)",
] as const;

function getCityColors(segments: ReadonlyArray<AnalyticsSegment>): string[] {
  return segments.map((segment) => {
    const normalized = segment.label.toLowerCase();
    if (normalized === "unknown") {
      return "var(--border-strong)";
    }
    if (normalized === "other cities") {
      return "var(--subtle-foreground)";
    }
    return "var(--primary)";
  });
}

function AnalyticsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading student analytics"
      className="flex flex-col gap-5"
    >
      <div className="border-border bg-surface flex flex-col justify-between gap-4 rounded-lg border p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="space-y-2">
          <div className="bg-surface-hover h-6 w-44 animate-pulse rounded" />
          <div className="bg-surface-hover h-4 w-64 animate-pulse rounded" />
        </div>
        <div className="border-border bg-surface-muted/50 flex h-16 w-44 animate-pulse items-center rounded-md border px-4" />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="border-border bg-surface flex flex-col gap-4 rounded-lg border p-5"
          >
            <div className="space-y-1.5">
              <div className="bg-surface-hover h-5 w-36 animate-pulse rounded" />
              <div className="bg-surface-hover h-3.5 w-52 animate-pulse rounded" />
            </div>
            <div className="bg-surface-hover h-48 w-full animate-pulse rounded-md" />
            <div className="bg-surface-hover h-14 w-full animate-pulse rounded-md" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading student analytics…</span>
    </div>
  );
}

export function StudentAnalyticsView() {
  const { status, data, error, retry } = useStudentAnalytics();
  const prefersReducedMotion = usePrefersReducedMotion();

  if (status === "loading") {
    return <AnalyticsSkeleton />;
  }

  if (status === "error" || !data) {
    return (
      <div className="border-border bg-surface flex flex-col gap-4 rounded-lg border p-5 sm:p-6">
        <header>
          <h1 className="text-foreground text-xl leading-7 font-semibold tracking-tight">
            Student Analytics
          </h1>
          <p className="text-muted-foreground mt-1 text-sm leading-5">
            Live student totals and demographic breakdowns.
          </p>
        </header>
        <div
          role="alert"
          className="border-danger-border bg-danger-surface text-danger flex flex-col items-start justify-between gap-3 rounded-md border p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p className="text-sm leading-5">
              {error?.message ??
                "Unable to load student analytics. Please try again."}
            </p>
          </div>
          <button
            type="button"
            onClick={retry}
            className="border-danger-border bg-surface text-foreground hover:bg-surface-muted focus-visible:ring-ring/30 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2"
          >
            <RotateCw className="size-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  const cityColors = getCityColors(data.cityBreakdown);
  const isEmpty = data.totalStudents === 0;

  return (
    <MotionConfig reducedMotion="user">
      <article
        aria-labelledby="analytics-title"
        className="flex w-full flex-col gap-5"
      >
        <motion.header
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.35, ease: [0.22, 1, 0.36, 1] }
          }
          className="border-border bg-surface flex flex-col justify-between gap-4 rounded-lg border p-5 sm:flex-row sm:items-center sm:p-6"
        >
          <div>
            <h1
              id="analytics-title"
              className="text-foreground text-xl leading-7 font-semibold tracking-tight"
            >
              Student Analytics
            </h1>
            <p className="text-muted-foreground mt-1 text-sm leading-5">
              Live overview of student status, balance ranges, gender, and
              cities.
            </p>
          </div>

          <div
            data-testid="total-students-kpi"
            className="border-border bg-surface-muted/60 flex shrink-0 items-center gap-3 rounded-md border px-4 py-3"
          >
            <div className="bg-surface border-border flex size-9 items-center justify-center rounded-md border">
              <Users
                className="text-foreground size-4"
                aria-hidden="true"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-muted-foreground text-xs font-medium">
                Total students
              </span>
              <CountUpNumber
                value={data.totalStudents}
                className="text-foreground text-2xl leading-7 font-semibold tracking-tight tabular-nums"
              />
            </div>
          </div>
        </motion.header>

        {isEmpty && (
          <div
            role="status"
            className="border-border bg-surface-muted/50 flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-8 text-center"
          >
            <Inbox
              className="text-subtle-foreground size-5"
              aria-hidden="true"
            />
            <p className="text-foreground mt-2 text-sm font-medium">
              No students found.
            </p>
            <p className="text-muted-foreground mt-0.5 text-xs">
              All breakdowns show 0 until student records are added.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <DonutBreakdownCard
            id="status-breakdown"
            title="Active vs Inactive"
            subtitle="Distribution of students by current status."
            totalStudents={data.totalStudents}
            segments={data.statusBreakdown}
            colors={STATUS_COLORS}
            delayIndex={1}
          />

          <BarBreakdownCard
            id="balance-breakdown"
            title="Balance"
            subtitle="Student counts grouped by read-only balance tier."
            orientation="vertical"
            segments={data.balanceBreakdown}
            colors={BALANCE_COLORS}
            emptyMessage="No balance data yet."
            delayIndex={2}
          />

          <DonutBreakdownCard
            id="gender-breakdown"
            title="Gender"
            subtitle="Distribution from linked student info records."
            totalStudents={data.totalStudents}
            segments={data.genderBreakdown}
            colors={GENDER_COLORS}
            delayIndex={3}
          />

          <BarBreakdownCard
            id="city-breakdown"
            title="Cities"
            subtitle="Top 10 cities extracted from student addresses."
            orientation="horizontal"
            segments={data.cityBreakdown}
            colors={cityColors}
            emptyMessage="No city data yet."
            delayIndex={4}
          />
        </div>
      </article>
    </MotionConfig>
  );
}
