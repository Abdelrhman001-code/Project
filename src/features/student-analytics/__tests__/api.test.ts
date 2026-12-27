import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  loadAnalytics,
  STUDENT_ANALYTICS_COLUMNS,
  STUDENT_INFO_ANALYTICS_COLUMNS,
} from "../api";

const mockOrderStudents = vi.fn();
const mockOrderInfo = vi.fn();

const mockSelect = vi.fn((columns: string) => {
  if (columns === STUDENT_ANALYTICS_COLUMNS) {
    return { order: mockOrderStudents };
  }
  if (columns === STUDENT_INFO_ANALYTICS_COLUMNS) {
    return { order: mockOrderInfo };
  }
  throw new Error(`Unexpected columns requested: ${columns}`);
});

const mockFrom = vi.fn(() => ({ select: mockSelect }));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ from: mockFrom }),
}));

describe("student-analytics api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("queries only the allowed columns on students and info_student and aggregates in the browser", async () => {
    mockOrderStudents.mockResolvedValue({
      data: [
        { student_id: 1, status: "active", balance: 150, info_student_id: 10 },
        { student_id: 2, status: "inactive", balance: 300, info_student_id: 99 },
      ],
      error: null,
    });
    mockOrderInfo.mockResolvedValue({
      data: [
        { info_id: 10, gender: "male", address: "Giza - Dokki, St. 129" },
      ],
      error: null,
    });

    const result = await loadAnalytics();

    expect(mockFrom).toHaveBeenCalledWith("students");
    expect(mockFrom).toHaveBeenCalledWith("info_student");
    expect(mockSelect).toHaveBeenCalledWith(
      "student_id, status, balance, info_student_id",
    );
    expect(mockSelect).toHaveBeenCalledWith("info_id, gender, address");
    expect(mockOrderStudents).toHaveBeenCalledWith("student_id", {
      ascending: true,
    });
    expect(mockOrderInfo).toHaveBeenCalledWith("info_id", { ascending: true });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.totalStudents).toBe(2);
      expect(result.data.statusBreakdown[0]).toMatchObject({
        label: "Active",
        count: 1,
        percentage: 50,
      });
      expect(result.data.genderBreakdown).toMatchObject([
        { label: "Male", count: 1, percentage: 50 },
        { label: "Female", count: 0, percentage: 0 },
        { label: "Other", count: 1, percentage: 50 },
      ]);
      expect(result.data.cityBreakdown.map((s) => [s.label, s.count])).toEqual([
        ["Giza", 1],
        ["Unknown", 1],
      ]);
    }
  });

  it("treats empty info_student rows as valid unmatched records when no query failed", async () => {
    mockOrderStudents.mockResolvedValue({
      data: [
        { student_id: 1, status: "active", balance: 50, info_student_id: 10 },
      ],
      error: null,
    });
    mockOrderInfo.mockResolvedValue({ data: [], error: null });

    const result = await loadAnalytics();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.totalStudents).toBe(1);
      expect(result.data.genderBreakdown[2]).toMatchObject({
        label: "Other",
        count: 1,
        percentage: 100,
      });
      expect(result.data.cityBreakdown).toMatchObject([
        { label: "Unknown", count: 1, percentage: 100 },
      ]);
    }
  });

  it("returns zeroed analytics when students table is empty", async () => {
    mockOrderStudents.mockResolvedValue({ data: [], error: null });
    mockOrderInfo.mockResolvedValue({ data: null, error: null });

    const result = await loadAnalytics();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.totalStudents).toBe(0);
      expect(result.data.cityBreakdown).toEqual([]);
    }
  });

  it("returns a generic error when students query fails without returning partial data", async () => {
    mockOrderStudents.mockResolvedValue({
      data: null,
      error: { code: "42501", message: "permission denied for students" },
    });
    mockOrderInfo.mockResolvedValue({
      data: [{ info_id: 1, gender: "female", address: "Cairo - Maadi" }],
      error: null,
    });

    await expect(loadAnalytics()).resolves.toEqual({
      ok: false,
      error: {
        code: "load_failed",
        message: "Unable to load student analytics. Please try again.",
      },
    });
  });

  it("returns a generic error when info_student query fails without returning partial data", async () => {
    mockOrderStudents.mockResolvedValue({
      data: [
        { student_id: 1, status: "active", balance: 100, info_student_id: 1 },
      ],
      error: null,
    });
    mockOrderInfo.mockResolvedValue({
      data: null,
      error: { code: "42501", message: "permission denied for info_student" },
    });

    await expect(loadAnalytics()).resolves.toEqual({
      ok: false,
      error: {
        code: "load_failed",
        message: "Unable to load student analytics. Please try again.",
      },
    });
  });

  it("catches thrown network failures and returns a generic error", async () => {
    mockOrderStudents.mockRejectedValue(new TypeError("Failed to fetch"));
    mockOrderInfo.mockResolvedValue({ data: [], error: null });

    await expect(loadAnalytics()).resolves.toEqual({
      ok: false,
      error: {
        code: "load_failed",
        message: "Unable to load student analytics. Please try again.",
      },
    });
  });
});
