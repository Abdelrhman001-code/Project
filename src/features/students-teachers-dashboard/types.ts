import type { Tables } from "@/lib/supabase/database.types";

export type StudentRow = Tables<"students">;
export type TeacherRow = Tables<"teachers">;

export interface DashboardData {
  students: StudentRow[];
  teachers: TeacherRow[];
}

export type DashboardErrorCode = "load_failed" | "update_failed";

export interface DashboardError {
  code: DashboardErrorCode;
  message: string;
}

export type DashboardResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: DashboardError };

export interface TableColumnDefinition<TRow> {
  key: keyof TRow & string;
  label: string;
  isNumeric?: boolean;
}

export type TableSectionStatus = "loading" | "success" | "error";

export const DASHBOARD_PAGE_SIZE = 20;

export interface PageResult<TRow> {
  rows: TRow[];
  hasMore: boolean;
}

export interface TableSectionState<TRow> {
  status: TableSectionStatus;
  data: TRow[];
  error: DashboardError | null;
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMoreError: DashboardError | null;
  isSaving: boolean;
  saveError: DashboardError | null;
  retry: () => void;
  loadMore: () => void;
  updateName: (id: number, name: string) => Promise<DashboardResult<TRow>>;
  clearSaveError: () => void;
}

export const NULL_PLACEHOLDER = "—";

export const STUDENT_COLUMNS: ReadonlyArray<
  TableColumnDefinition<StudentRow>
> = [
  { key: "student_id", label: "student_id", isNumeric: true },
  { key: "name", label: "name" },
  { key: "status", label: "status" },
  { key: "balance", label: "balance", isNumeric: true },
  { key: "account_id", label: "account_id", isNumeric: true },
  { key: "info_student_id", label: "info_student_id", isNumeric: true },
] as const;

export const TEACHER_COLUMNS: ReadonlyArray<
  TableColumnDefinition<TeacherRow>
> = [
  { key: "teacher_id", label: "teacher_id", isNumeric: true },
  { key: "name", label: "name" },
  { key: "status", label: "status" },
  { key: "available_balance", label: "available_balance", isNumeric: true },
  { key: "pending_balance", label: "pending_balance", isNumeric: true },
  { key: "account_id", label: "account_id", isNumeric: true },
  { key: "info_teacher_id", label: "info_teacher_id", isNumeric: true },
] as const;
