import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  listStudents,
  listTeachers,
  updateStudentName,
  updateTeacherName,
} from "../api";

const mockOrder = vi.fn();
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

describe("students-teachers-dashboard api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("queries students with exact columns ordered by student_id ascending", async () => {
    const rows = [
      {
        student_id: 1,
        name: "Amina Hassan",
        status: "active",
        balance: 0,
        account_id: 10,
        info_student_id: 20,
      },
    ];
    mockOrder.mockResolvedValue({ data: rows, error: null });

    const result = await listStudents();

    expect(mockFrom).toHaveBeenCalledWith("students");
    expect(mockSelect).toHaveBeenCalledWith(
      "student_id, name, status, balance, account_id, info_student_id",
    );
    expect(mockOrder).toHaveBeenCalledWith("student_id", { ascending: true });
    expect(result).toEqual({ ok: true, data: rows });
  });

  it("queries teachers with exact columns ordered by teacher_id ascending", async () => {
    const rows = [
      {
        teacher_id: 2,
        name: "Karim Nabil",
        status: null,
        available_balance: 150.5,
        pending_balance: null,
        account_id: null,
        info_teacher_id: 30,
      },
    ];
    mockOrder.mockResolvedValue({ data: rows, error: null });

    const result = await listTeachers();

    expect(mockFrom).toHaveBeenCalledWith("teachers");
    expect(mockSelect).toHaveBeenCalledWith(
      "teacher_id, name, status, available_balance, pending_balance, account_id, info_teacher_id",
    );
    expect(mockOrder).toHaveBeenCalledWith("teacher_id", { ascending: true });
    expect(result).toEqual({ ok: true, data: rows });
  });

  it("returns empty array when Supabase returns null data without error", async () => {
    mockOrder.mockResolvedValue({ data: null, error: null });

    await expect(listStudents()).resolves.toEqual({ ok: true, data: [] });
    await expect(listTeachers()).resolves.toEqual({ ok: true, data: [] });
  });

  it("maps RLS/permission errors to a generic message without leaking backend text", async () => {
    mockOrder.mockResolvedValue({
      data: null,
      error: {
        code: "42501",
        message: "permission denied for table students",
      },
    });

    const result = await listStudents();

    expect(result).toEqual({
      ok: false,
      error: {
        code: "load_failed",
        message: "Unable to load students. Please try again.",
      },
    });
  });

  it("catches thrown network failures and returns a generic error", async () => {
    mockOrder.mockRejectedValue(new TypeError("Failed to fetch secret-host"));

    const result = await listTeachers();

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
