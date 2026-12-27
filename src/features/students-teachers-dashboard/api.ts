import { createClient } from "@/lib/supabase/client";
import { editNameSchema } from "./schema";
import type {
  DashboardError,
  DashboardResult,
  StudentRow,
  TeacherRow,
} from "./types";

const STUDENT_SELECT_COLUMNS =
  "student_id, name, status, balance, account_id, info_student_id" as const;

const TEACHER_SELECT_COLUMNS =
  "teacher_id, name, status, available_balance, pending_balance, account_id, info_teacher_id" as const;

const UPDATE_ERROR_MESSAGE = "Unable to save the name. Please try again.";

function createLoadError(sectionLabel: string): DashboardError {
  return {
    code: "load_failed",
    message: `Unable to load ${sectionLabel}. Please try again.`,
  };
}

function createUpdateError(): DashboardError {
  return {
    code: "update_failed",
    message: UPDATE_ERROR_MESSAGE,
  };
}

export async function listStudents(): Promise<DashboardResult<StudentRow[]>> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("students")
      .select(STUDENT_SELECT_COLUMNS)
      .order("student_id", { ascending: true });

    if (error) {
      return { ok: false, error: createLoadError("students") };
    }

    return { ok: true, data: data ?? [] };
  } catch {
    return { ok: false, error: createLoadError("students") };
  }
}

export async function listTeachers(): Promise<DashboardResult<TeacherRow[]>> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("teachers")
      .select(TEACHER_SELECT_COLUMNS)
      .order("teacher_id", { ascending: true });

    if (error) {
      return { ok: false, error: createLoadError("teachers") };
    }

    return { ok: true, data: data ?? [] };
  } catch {
    return { ok: false, error: createLoadError("teachers") };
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
