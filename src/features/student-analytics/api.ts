import { createClient } from "@/lib/supabase/client";
import type {
  AnalyticsError,
  AnalyticsResult,
  StudentAnalyticsData,
} from "./types";
import { aggregateStudentAnalytics } from "./utils/aggregate-analytics";

export const STUDENT_ANALYTICS_COLUMNS =
  "student_id, status, balance, info_student_id" as const;

export const STUDENT_INFO_ANALYTICS_COLUMNS =
  "info_id, gender, address" as const;

const LOAD_ERROR_MESSAGE =
  "Unable to load student analytics. Please try again.";

function createLoadError(): AnalyticsError {
  return {
    code: "load_failed",
    message: LOAD_ERROR_MESSAGE,
  };
}

export async function loadAnalytics(): Promise<
  AnalyticsResult<StudentAnalyticsData>
> {
  try {
    const supabase = createClient();

    const [studentsResult, infoResult] = await Promise.all([
      supabase
        .from("students")
        .select(STUDENT_ANALYTICS_COLUMNS)
        .order("student_id", { ascending: true }),
      supabase
        .from("info_student")
        .select(STUDENT_INFO_ANALYTICS_COLUMNS)
        .order("info_id", { ascending: true }),
    ]);

    if (studentsResult.error || infoResult.error) {
      return { ok: false, error: createLoadError() };
    }

    const data = aggregateStudentAnalytics(
      studentsResult.data ?? [],
      infoResult.data ?? [],
    );

    return { ok: true, data };
  } catch {
    return { ok: false, error: createLoadError() };
  }
}
