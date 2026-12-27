import type { Tables } from "@/lib/supabase/database.types";

export type StudentAnalyticsSourceRow = Pick<
  Tables<"students">,
  "student_id" | "status" | "balance" | "info_student_id"
>;

export type StudentInfoSourceRow = Pick<
  Tables<"info_student">,
  "info_id" | "gender" | "address"
>;

export interface AnalyticsSegment {
  label: string;
  count: number;
  percentage: number;
  description: string;
}

export interface StudentAnalyticsData {
  totalStudents: number;
  statusBreakdown: AnalyticsSegment[];
  balanceBreakdown: AnalyticsSegment[];
  genderBreakdown: AnalyticsSegment[];
  cityBreakdown: AnalyticsSegment[];
}

export type AnalyticsErrorCode = "load_failed";

export interface AnalyticsError {
  code: AnalyticsErrorCode;
  message: string;
}

export type AnalyticsResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: AnalyticsError };

export type AnalyticsLoadStatus = "loading" | "success" | "error";

export interface StudentAnalyticsState {
  status: AnalyticsLoadStatus;
  data: StudentAnalyticsData | null;
  error: AnalyticsError | null;
  retry: () => void;
}
