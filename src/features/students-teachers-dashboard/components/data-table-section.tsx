"use client";

import { AlertCircle, Inbox, Loader2, Pencil, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  NULL_PLACEHOLDER,
  type TableColumnDefinition,
  type TableSectionState,
} from "../types";

interface DataTableSectionProps<TRow> {
  id: string;
  title: string;
  columns: ReadonlyArray<TableColumnDefinition<TRow>>;
  state: TableSectionState<TRow>;
  emptyMessage: string;
  getRowKey: (row: TRow) => string | number;
  getRowName: (row: TRow) => string;
  onEditRow: (row: TRow) => void;
}

function renderCellValue(value: unknown) {
  if (value === null || value === undefined) {
    return (
      <span className="text-subtle-foreground" aria-label="Empty value">
        {NULL_PLACEHOLDER}
      </span>
    );
  }

  return String(value);
}

const SKELETON_ROW_COUNT = 3;

export function DataTableSection<TRow>({
  id,
  title,
  columns,
  state,
  emptyMessage,
  getRowKey,
  getRowName,
  onEditRow,
}: DataTableSectionProps<TRow>) {
  const headingId = `${id}-heading`;

  return (
    <section aria-labelledby={headingId} className="min-w-0 p-5 sm:p-6">
      <h2
        id={headingId}
        className="text-foreground text-base leading-6 font-semibold tracking-tight"
      >
        {title}
      </h2>

      <div className="mt-4 min-w-0">
        {state.status === "loading" && (
          <div
            role="status"
            aria-label={`Loading ${title}`}
            className="border-border overflow-x-auto rounded-md border"
          >
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-border bg-surface-muted border-b">
                <tr>
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      scope="col"
                      className="text-muted-foreground px-4 py-2.5 text-xs font-medium whitespace-nowrap"
                    >
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-border divide-y">
                {Array.from({ length: SKELETON_ROW_COUNT }).map((_, rowIdx) => (
                  <tr key={rowIdx}>
                    {columns.map((column) => (
                      <td key={column.key} className="px-4 py-3">
                        <div className="bg-surface-hover h-4 w-20 animate-pulse rounded" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <span className="sr-only">Loading {title}…</span>
          </div>
        )}

        {state.status === "error" && (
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
                {state.error?.message ??
                  "Unable to load data. Please try again."}
              </p>
            </div>
            <button
              type="button"
              onClick={state.retry}
              className="border-danger-border bg-surface text-foreground hover:bg-surface-muted focus-visible:ring-ring/30 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2"
            >
              <RotateCw className="size-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {state.status === "success" && state.data.length === 0 && (
          <div className="border-border bg-surface-muted/50 flex flex-col items-center justify-center rounded-md border border-dashed px-4 py-10 text-center">
            <Inbox
              className="text-subtle-foreground size-5"
              aria-hidden="true"
            />
            <p className="text-muted-foreground mt-2 text-sm">{emptyMessage}</p>
          </div>
        )}

        {state.status === "success" && state.data.length > 0 && (
          <>
            <div className="border-border overflow-x-auto rounded-md border">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-border bg-surface-muted border-b">
                  <tr>
                    {columns.map((column) => (
                      <th
                        key={column.key}
                        scope="col"
                        className="text-muted-foreground px-4 py-2.5 text-xs font-medium whitespace-nowrap"
                      >
                        {column.label}
                      </th>
                    ))}
                    <th
                      scope="col"
                      className="text-muted-foreground px-4 py-2.5 text-right text-xs font-medium whitespace-nowrap"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {state.data.map((row) => (
                    <tr
                      key={getRowKey(row)}
                      className="hover:bg-surface-muted/60 transition-colors"
                    >
                      {columns.map((column) => (
                        <td
                          key={column.key}
                          className={cn(
                            "text-foreground px-4 py-3 whitespace-nowrap",
                            column.isNumeric && "tabular-nums",
                          )}
                        >
                          {renderCellValue(row[column.key])}
                        </td>
                      ))}
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          aria-label={`Edit ${getRowName(row)}`}
                          onClick={() => onEditRow(row)}
                          className="border-border bg-surface text-foreground hover:bg-surface-muted focus-visible:ring-ring/30 inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {state.loadMoreError && (
              <div
                role="alert"
                className="border-danger-border bg-danger-surface text-danger mt-3 flex flex-col items-start justify-between gap-3 rounded-md border p-3.5 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <p className="text-sm leading-5">
                    {state.loadMoreError.message}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={state.isLoadingMore}
                  onClick={state.loadMore}
                  className="border-danger-border bg-surface text-foreground hover:bg-surface-muted focus-visible:ring-ring/30 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RotateCw className="size-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {!state.loadMoreError && state.hasMore && (
              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  disabled={state.isLoadingMore}
                  aria-busy={state.isLoadingMore}
                  onClick={state.loadMore}
                  className="border-border bg-surface text-foreground hover:bg-surface-muted focus-visible:ring-ring/30 inline-flex h-9 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {state.isLoadingMore && (
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  <span>{state.isLoadingMore ? "Loading…" : "Load more"}</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
