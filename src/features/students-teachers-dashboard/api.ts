import { createClient } from "@/lib/supabase/client";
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

function createLoadError(sectionLabel: string): DashboardError {
  return {
    code: "load_failed",
    message: `Unable to load ${sectionLabel}. Please try again.`,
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
