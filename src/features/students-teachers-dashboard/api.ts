import { createClient } from "@/lib/supabase/client";
import { editNameSchema } from "./schema";
import {
  DASHBOARD_PAGE_SIZE,
  type DashboardError,
  type DashboardResult,
  type PageResult,
  type StudentRow,
  type TeacherRow,
} from "./types";

const STUDENT_SELECT_COLUMNS =
  "student_id, name, status, balance, account_id, info_student_id" as const;

const TEACHER_SELECT_COLUMNS =
  "teacher_id, name, status, available_balance, pending_balance, account_id, info_teacher_id" as const;

const UPDATE_ERROR_MESSAGE = "Unable to save the name. Please try again.";

function createLoadError(
  sectionLabel: string,
  isLoadMore = false,
): DashboardError {
  return {
    code: "load_failed",
    message: isLoadMore
      ? `Unable to load more ${sectionLabel}. Please try again.`
      : `Unable to load ${sectionLabel}. Please try again.`,
  };
}

function normalizeOffset(offset: number): number {
  return Number.isInteger(offset) && offset >= 0 ? offset : 0;
}

function toPageResult<TRow>(rows: TRow[] | null): PageResult<TRow> {
  const safeRows = rows ?? [];
  const hasMore = safeRows.length > DASHBOARD_PAGE_SIZE;

  return {
    rows: hasMore ? safeRows.slice(0, DASHBOARD_PAGE_SIZE) : safeRows,
    hasMore,
  };
}

function createUpdateError(): DashboardError {
  return {
    code: "update_failed",
    message: UPDATE_ERROR_MESSAGE,
  };
}

export async function listStudents(
  offset = 0,
): Promise<DashboardResult<PageResult<StudentRow>>> {
  const safeOffset = normalizeOffset(offset);
  const isLoadMore = safeOffset > 0;

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("students")
      .select(STUDENT_SELECT_COLUMNS)
      .order("student_id", { ascending: true })
      .range(safeOffset, safeOffset + DASHBOARD_PAGE_SIZE);

    if (error) {
      return { ok: false, error: createLoadError("students", isLoadMore) };
    }

    return { ok: true, data: toPageResult(data) };
  } catch {
    return { ok: false, error: createLoadError("students", isLoadMore) };
  }
}

export async function listTeachers(
  offset = 0,
): Promise<DashboardResult<PageResult<TeacherRow>>> {
  const safeOffset = normalizeOffset(offset);
  const isLoadMore = safeOffset > 0;

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("teachers")
      .select(TEACHER_SELECT_COLUMNS)
      .order("teacher_id", { ascending: true })
      .range(safeOffset, safeOffset + DASHBOARD_PAGE_SIZE);

    if (error) {
      return { ok: false, error: createLoadError("teachers", isLoadMore) };
    }

    return { ok: true, data: toPageResult(data) };
  } catch {
    return { ok: false, error: createLoadError("teachers", isLoadMore) };
  }
}

export async function updateStudentName(
  studentId: number,
  name: string,
): Promise<DashboardResult<StudentRow>> {
  const parsed = editNameSchema.safeParse({ name });
  if (!parsed.success) {
    return { ok: false, error: createUpdateError() };
  }

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("students")
      .update({ name: parsed.data.name })
      .eq("student_id", studentId)
      .select(STUDENT_SELECT_COLUMNS);

    if (error || !Array.isArray(data) || data.length !== 1) {
      return { ok: false, error: createUpdateError() };
    }

    return { ok: true, data: data[0] };
  } catch {
    return { ok: false, error: createUpdateError() };
  }
}

export async function updateTeacherName(
  teacherId: number,
  name: string,
): Promise<DashboardResult<TeacherRow>> {
  const parsed = editNameSchema.safeParse({ name });
  if (!parsed.success) {
    return { ok: false, error: createUpdateError() };
  }

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("teachers")
      .update({ name: parsed.data.name })
      .eq("teacher_id", teacherId)
      .select(TEACHER_SELECT_COLUMNS);

    if (error || !Array.isArray(data) || data.length !== 1) {
      return { ok: false, error: createUpdateError() };
    }

    return { ok: true, data: data[0] };
  } catch {
    return { ok: false, error: createUpdateError() };
  }
}
