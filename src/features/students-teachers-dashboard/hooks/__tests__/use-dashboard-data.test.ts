import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useDashboardData } from "../use-dashboard-data";
import type {
  DashboardResult,
  PageResult,
  StudentRow,
  TeacherRow,
} from "../../types";

const mockListStudents =
  vi.fn<(offset?: number) => Promise<DashboardResult<PageResult<StudentRow>>>>();
const mockListTeachers =
  vi.fn<(offset?: number) => Promise<DashboardResult<PageResult<TeacherRow>>>>();
const mockUpdateStudentName =
  vi.fn<(id: number, name: string) => Promise<DashboardResult<StudentRow>>>();
const mockUpdateTeacherName =
  vi.fn<(id: number, name: string) => Promise<DashboardResult<TeacherRow>>>();

vi.mock("../../api", () => ({
  listStudents: (offset?: number) => mockListStudents(offset),
  listTeachers: (offset?: number) => mockListTeachers(offset),
  updateStudentName: (id: number, name: string) =>
    mockUpdateStudentName(id, name),
  updateTeacherName: (id: number, name: string) =>
    mockUpdateTeacherName(id, name),
}));

function makeStudents(count: number, startId = 1): StudentRow[] {
  return Array.from({ length: count }, (_, idx) => ({
    student_id: startId + idx,
    name: `Student ${startId + idx}`,
    status: "active",
    balance: 0,
    account_id: 1,
    info_student_id: startId + idx,
  }));
}

function makeTeachers(count: number, startId = 1): TeacherRow[] {
  return Array.from({ length: count }, (_, idx) => ({
    teacher_id: startId + idx,
    name: `Teacher ${startId + idx}`,
    status: null,
    available_balance: 100,
    pending_balance: 0,
    account_id: 2,
    info_teacher_id: startId + idx,
  }));
}

describe("useDashboardData", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads the first page for both sections and appends only the requested section without duplicates", async () => {
    const firstStudents = makeStudents(20, 1);
    const secondStudents = [
      firstStudents[19],
      ...makeStudents(5, 21),
    ];
    const firstTeachers = makeTeachers(2, 1);

    mockListStudents
      .mockResolvedValueOnce({
        ok: true,
        data: { rows: firstStudents, hasMore: true },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: { rows: secondStudents, hasMore: false },
      });
    mockListTeachers.mockResolvedValueOnce({
      ok: true,
      data: { rows: firstTeachers, hasMore: false },
    });

    const { result } = renderHook(() => useDashboardData());

    await waitFor(() => {
      expect(result.current.students.status).toBe("success");
      expect(result.current.teachers.status).toBe("success");
    });

    expect(mockListStudents).toHaveBeenCalledWith(0);
    expect(mockListTeachers).toHaveBeenCalledWith(0);
    expect(result.current.students.data).toHaveLength(20);
    expect(result.current.students.hasMore).toBe(true);
    expect(result.current.teachers.hasMore).toBe(false);

    // Calling loadMore on a section with hasMore=false is a no-op
    act(() => {
      result.current.teachers.loadMore();
    });
    expect(mockListTeachers).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.students.loadMore();
    });

    await waitFor(() => {
      expect(result.current.students.isLoadingMore).toBe(false);
    });

    expect(mockListStudents).toHaveBeenCalledTimes(2);
    expect(mockListStudents).toHaveBeenLastCalledWith(20);
    expect(result.current.students.data).toHaveLength(25);
    expect(result.current.students.data.map((s) => s.student_id)).toEqual(
      Array.from({ length: 25 }, (_, i) => i + 1),
    );
    expect(result.current.students.hasMore).toBe(false);
    expect(result.current.teachers.data).toEqual(firstTeachers);
  });

  it("guards against overlapping loadMore calls", async () => {
    let resolvePage2!: (value: DashboardResult<PageResult<StudentRow>>) => void;

    mockListStudents
      .mockResolvedValueOnce({
        ok: true,
        data: { rows: makeStudents(20, 1), hasMore: true },
      })
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolvePage2 = resolve;
        }),
      );
    mockListTeachers.mockResolvedValueOnce({
      ok: true,
      data: { rows: [], hasMore: false },
    });

    const { result } = renderHook(() => useDashboardData());

    await waitFor(() => {
      expect(result.current.students.status).toBe("success");
    });

    act(() => {
      result.current.students.loadMore();
      result.current.students.loadMore();
      result.current.students.loadMore();
    });

    expect(mockListStudents).toHaveBeenCalledTimes(2);
    expect(result.current.students.isLoadingMore).toBe(true);
    expect(result.current.students.data).toHaveLength(20);

    await act(async () => {
      resolvePage2({
        ok: true,
        data: { rows: makeStudents(20, 21), hasMore: true },
      });
    });

    expect(result.current.students.isLoadingMore).toBe(false);
    expect(result.current.students.data).toHaveLength(40);
  });

  it("preserves a concurrent name edit when an in-flight loadMore page resolves", async () => {
    let resolvePage2!: (value: DashboardResult<PageResult<StudentRow>>) => void;

    mockListStudents
      .mockResolvedValueOnce({
        ok: true,
        data: { rows: makeStudents(20, 1), hasMore: true },
      })
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolvePage2 = resolve;
        }),
      );
    mockListTeachers.mockResolvedValueOnce({
      ok: true,
      data: { rows: [], hasMore: false },
    });
    mockUpdateStudentName.mockResolvedValueOnce({
      ok: true,
      data: { ...makeStudents(1, 1)[0], name: "Edited Student" },
    });

    const { result } = renderHook(() => useDashboardData());

    await waitFor(() => {
      expect(result.current.students.status).toBe("success");
    });

    act(() => {
      result.current.students.loadMore();
    });

    await act(async () => {
      await result.current.students.updateName(1, "Edited Student");
    });

    expect(result.current.students.data[0]?.name).toBe("Edited Student");

    await act(async () => {
      resolvePage2({
        ok: true,
        data: { rows: makeStudents(5, 21), hasMore: false },
      });
    });

    expect(result.current.students.data).toHaveLength(25);
    expect(result.current.students.data[0]?.name).toBe("Edited Student");
    expect(result.current.students.data[24]?.student_id).toBe(25);
  });

  it("keeps loaded rows intact on loadMore failure and retries the same offset", async () => {
    mockListStudents
      .mockResolvedValueOnce({
        ok: true,
        data: { rows: makeStudents(20, 1), hasMore: true },
      })
      .mockResolvedValueOnce({
        ok: false,
        error: {
          code: "load_failed",
          message: "Unable to load more students. Please try again.",
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: { rows: makeStudents(5, 21), hasMore: false },
      });
    mockListTeachers.mockResolvedValueOnce({
      ok: true,
      data: { rows: makeTeachers(1, 1), hasMore: false },
    });

    const { result } = renderHook(() => useDashboardData());

    await waitFor(() => {
      expect(result.current.students.status).toBe("success");
    });

    act(() => {
      result.current.students.loadMore();
    });

    await waitFor(() => {
      expect(result.current.students.loadMoreError).toEqual({
        code: "load_failed",
        message: "Unable to load more students. Please try again.",
      });
    });

    expect(result.current.students.data).toHaveLength(20);
    expect(result.current.students.hasMore).toBe(true);
    expect(result.current.teachers.loadMoreError).toBeNull();

    act(() => {
      result.current.students.loadMore();
    });

    await waitFor(() => {
      expect(result.current.students.isLoadingMore).toBe(false);
    });

    expect(mockListStudents).toHaveBeenNthCalledWith(2, 20);
    expect(mockListStudents).toHaveBeenNthCalledWith(3, 20);
    expect(result.current.students.loadMoreError).toBeNull();
    expect(result.current.students.data).toHaveLength(25);
    expect(result.current.students.hasMore).toBe(false);
  });

  it("ignores stale loadMore responses after retry or unmount", async () => {
    let resolveStalePage2!: (
      value: DashboardResult<PageResult<StudentRow>>,
    ) => void;
    let resolveReload!: (
      value: DashboardResult<PageResult<StudentRow>>,
    ) => void;

    mockListStudents
      .mockResolvedValueOnce({
        ok: true,
        data: { rows: makeStudents(20, 1), hasMore: true },
      })
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveStalePage2 = resolve;
        }),
      )
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveReload = resolve;
        }),
      );
    mockListTeachers.mockResolvedValueOnce({
      ok: true,
      data: { rows: [], hasMore: false },
    });

    const { result, unmount } = renderHook(() => useDashboardData());

    await waitFor(() => {
      expect(result.current.students.status).toBe("success");
    });

    act(() => {
      result.current.students.loadMore();
    });
    expect(result.current.students.isLoadingMore).toBe(true);

    act(() => {
      result.current.students.retry();
    });
    expect(result.current.students.status).toBe("loading");
    expect(result.current.students.isLoadingMore).toBe(false);

    // Resolve stale page 2 — must be ignored
    await act(async () => {
      resolveStalePage2({
        ok: true,
        data: { rows: makeStudents(20, 21), hasMore: false },
      });
    });

    expect(result.current.students.status).toBe("loading");
    expect(result.current.students.data).toEqual([]);

    const reloadedRows = makeStudents(3, 100);
    await act(async () => {
      resolveReload({
        ok: true,
        data: { rows: reloadedRows, hasMore: true },
      });
    });

    expect(result.current.students.status).toBe("success");
    expect(result.current.students.data).toEqual(reloadedRows);

    // Start another loadMore, unmount before it resolves
    let resolveAfterUnmount!: (
      value: DashboardResult<PageResult<StudentRow>>,
    ) => void;
    mockListStudents.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveAfterUnmount = resolve;
      }),
    );

    act(() => {
      result.current.students.loadMore();
    });

    unmount();

    await act(async () => {
      resolveAfterUnmount({
        ok: true,
        data: { rows: makeStudents(2, 200), hasMore: false },
      });
    });
  });
});
