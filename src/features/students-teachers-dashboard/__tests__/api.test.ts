import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  listStudents,
  listTeachers,
  updateStudentName,
  updateTeacherName,
} from "../api";
import { DASHBOARD_PAGE_SIZE, type StudentRow, type TeacherRow } from "../types";

const mockRange = vi.fn();
const mockOrder = vi.fn(() => ({ range: mockRange }));
const mockSelect = vi.fn(() => ({ order: mockOrder }));
const mockUpdateSelect = vi.fn();
const mockEq = vi.fn(() => ({ select: mockUpdateSelect }));
const mockUpdate = vi.fn(() => ({ eq: mockEq }));
const mockFrom = vi.fn(() => ({
  select: mockSelect,
  update: mockUpdate,
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ from: mockFrom }),
}));

function makeStudents(count: number, startId = 1): StudentRow[] {
  return Array.from({ length: count }, (_, idx) => ({
    student_id: startId + idx,
    name: `Student ${startId + idx}`,
    status: "active",
    balance: 0,
    account_id: 10,
    info_student_id: startId + idx,
  }));
}

function makeTeachers(count: number, startId = 1): TeacherRow[] {
  return Array.from({ length: count }, (_, idx) => ({
    teacher_id: startId + idx,
    name: `Teacher ${startId + idx}`,
    status: null,
    available_balance: 150.5,
    pending_balance: null,
    account_id: null,
    info_teacher_id: startId + idx,
  }));
}

describe("students-teachers-dashboard api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("queries students page with exact columns, no count option, ascending student_id order, and PAGE_SIZE+1 range", async () => {
    const rows = makeStudents(1);
    mockRange.mockResolvedValue({ data: rows, error: null });

    const result = await listStudents();

    expect(mockFrom).toHaveBeenCalledWith("students");
    expect(mockSelect).toHaveBeenCalledWith(
      "student_id, name, status, balance, account_id, info_student_id",
    );
    expect(mockOrder).toHaveBeenCalledWith("student_id", { ascending: true });
    expect(mockRange).toHaveBeenCalledWith(0, DASHBOARD_PAGE_SIZE);
    expect(result).toEqual({
      ok: true,
      data: { rows, hasMore: false },
    });
  });

  it("queries teachers page with exact columns, no count option, ascending teacher_id order, and PAGE_SIZE+1 range", async () => {
    const rows = makeTeachers(1, 2);
    mockRange.mockResolvedValue({ data: rows, error: null });

    const result = await listTeachers();

    expect(mockFrom).toHaveBeenCalledWith("teachers");
    expect(mockSelect).toHaveBeenCalledWith(
      "teacher_id, name, status, available_balance, pending_balance, account_id, info_teacher_id",
    );
    expect(mockOrder).toHaveBeenCalledWith("teacher_id", { ascending: true });
    expect(mockRange).toHaveBeenCalledWith(0, DASHBOARD_PAGE_SIZE);
    expect(result).toEqual({
      ok: true,
      data: { rows, hasMore: false },
    });
  });

  it("slices to 20 rows and sets hasMore=true when 21 rows are returned", async () => {
    const twentyOneStudents = makeStudents(DASHBOARD_PAGE_SIZE + 1, 1);
    mockRange.mockResolvedValue({ data: twentyOneStudents, error: null });

    const result = await listStudents(0);

    expect(mockRange).toHaveBeenCalledWith(0, 20);
    expect(result).toEqual({
      ok: true,
      data: {
        rows: twentyOneStudents.slice(0, DASHBOARD_PAGE_SIZE),
        hasMore: true,
      },
    });
  });

  it("requests subsequent pages at the provided offset and sets hasMore=false at exactly 20 rows", async () => {
    const twentyTeachers = makeTeachers(DASHBOARD_PAGE_SIZE, 21);
    mockRange.mockResolvedValue({ data: twentyTeachers, error: null });

    const result = await listTeachers(20);

    expect(mockRange).toHaveBeenCalledWith(20, 40);
    expect(result).toEqual({
      ok: true,
      data: { rows: twentyTeachers, hasMore: false },
    });
  });

  it("normalizes invalid offsets to 0", async () => {
    mockRange.mockResolvedValue({ data: [], error: null });

    await listStudents(-5);
    expect(mockRange).toHaveBeenLastCalledWith(0, DASHBOARD_PAGE_SIZE);

    await listTeachers(Number.NaN);
    expect(mockRange).toHaveBeenLastCalledWith(0, DASHBOARD_PAGE_SIZE);
  });

  it("returns empty page with hasMore=false when Supabase returns null data without error", async () => {
    mockRange.mockResolvedValue({ data: null, error: null });

    await expect(listStudents()).resolves.toEqual({
      ok: true,
      data: { rows: [], hasMore: false },
    });
    await expect(listTeachers()).resolves.toEqual({
      ok: true,
      data: { rows: [], hasMore: false },
    });
  });

  it("maps initial RLS/permission errors to a generic message without leaking backend text", async () => {
    mockRange.mockResolvedValue({
      data: null,
      error: {
        code: "42501",
        message: "permission denied for table students",
      },
    });

    const result = await listStudents(0);

    expect(result).toEqual({
      ok: false,
      error: {
        code: "load_failed",
        message: "Unable to load students. Please try again.",
      },
    });
  });

  it("maps load-more errors and thrown failures to generic load-more messages without leaking raw text", async () => {
    mockRange.mockResolvedValue({
      data: null,
      error: {
        code: "42501",
        message: "permission denied for table students",
      },
    });

    await expect(listStudents(20)).resolves.toEqual({
      ok: false,
      error: {
        code: "load_failed",
        message: "Unable to load more students. Please try again.",
      },
    });

    mockRange.mockRejectedValue(new TypeError("Failed to fetch secret-host"));

    await expect(listTeachers(20)).resolves.toEqual({
      ok: false,
      error: {
        code: "load_failed",
        message: "Unable to load more teachers. Please try again.",
      },
    });
  });

  it("catches thrown initial network failures and returns a generic error", async () => {
    mockRange.mockRejectedValue(new TypeError("Failed to fetch secret-host"));

    const result = await listTeachers(0);

    expect(result).toEqual({
      ok: false,
      error: {
        code: "load_failed",
        message: "Unable to load teachers. Please try again.",
      },
    });
  });

  it("updates only trimmed student name by student_id and returns the updated row", async () => {
    const updatedRow = {
      student_id: 1,
      name: "Amina Ali",
      status: "active",
      balance: 0,
      account_id: 10,
      info_student_id: 20,
    };
    mockUpdateSelect.mockResolvedValue({ data: [updatedRow], error: null });

    const result = await updateStudentName(1, "  Amina Ali  ");

    expect(mockFrom).toHaveBeenCalledWith("students");
    expect(mockUpdate).toHaveBeenCalledWith({ name: "Amina Ali" });
    expect(mockEq).toHaveBeenCalledWith("student_id", 1);
    expect(mockUpdateSelect).toHaveBeenCalledWith(
      "student_id, name, status, balance, account_id, info_student_id",
    );
    expect(result).toEqual({ ok: true, data: updatedRow });
  });

  it("updates only trimmed teacher name by teacher_id and returns the updated row", async () => {
    const updatedRow = {
      teacher_id: 5,
      name: "Tarek Salem",
      status: null,
      available_balance: 240,
      pending_balance: 60,
      account_id: 99,
      info_teacher_id: null,
    };
    mockUpdateSelect.mockResolvedValue({ data: [updatedRow], error: null });

    const result = await updateTeacherName(5, "  Tarek Salem ");

    expect(mockFrom).toHaveBeenCalledWith("teachers");
    expect(mockUpdate).toHaveBeenCalledWith({ name: "Tarek Salem" });
    expect(mockEq).toHaveBeenCalledWith("teacher_id", 5);
    expect(mockUpdateSelect).toHaveBeenCalledWith(
      "teacher_id, name, status, available_balance, pending_balance, account_id, info_teacher_id",
    );
    expect(result).toEqual({ ok: true, data: updatedRow });
  });

  it("treats zero returned rows (silent RLS block or missing row) as update_failed", async () => {
    mockUpdateSelect.mockResolvedValue({ data: [], error: null });

    await expect(updateStudentName(999, "New Name")).resolves.toEqual({
      ok: false,
      error: {
        code: "update_failed",
        message: "Unable to save the name. Please try again.",
      },
    });
  });

  it("maps update permission/network errors to generic update_failed without leaking raw text", async () => {
    mockUpdateSelect.mockResolvedValue({
      data: null,
      error: {
        code: "42501",
        message: "new row violates row-level security policy",
      },
    });

    await expect(updateTeacherName(5, "New Name")).resolves.toEqual({
      ok: false,
      error: {
        code: "update_failed",
        message: "Unable to save the name. Please try again.",
      },
    });

    mockUpdateSelect.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(updateStudentName(1, "New Name")).resolves.toEqual({
      ok: false,
      error: {
        code: "update_failed",
        message: "Unable to save the name. Please try again.",
      },
    });
  });

  it("rejects empty or whitespace-only names without calling Supabase", async () => {
    const result = await updateStudentName(1, "   ");

    expect(mockFrom).not.toHaveBeenCalled();
    expect(result).toEqual({
      ok: false,
      error: {
        code: "update_failed",
        message: "Unable to save the name. Please try again.",
      },
    });
  });
});
