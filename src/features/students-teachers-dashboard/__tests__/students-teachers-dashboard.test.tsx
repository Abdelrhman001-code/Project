import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StudentsTeachersDashboard } from "../components/students-teachers-dashboard";
import type { DashboardResult, StudentRow, TeacherRow } from "../types";

const mockListStudents = vi.fn<() => Promise<DashboardResult<StudentRow[]>>>();
const mockListTeachers = vi.fn<() => Promise<DashboardResult<TeacherRow[]>>>();

vi.mock("../api", () => ({
  listStudents: () => mockListStudents(),
  listTeachers: () => mockListTeachers(),
}));

const sampleStudents: StudentRow[] = [
  {
    student_id: 1,
    name: "Salma Adel",
    status: "active",
    balance: 0,
    account_id: null,
    info_student_id: 12,
  },
];

const sampleTeachers: TeacherRow[] = [
  {
    teacher_id: 5,
    name: "Tarek Mansour",
    status: null,
    available_balance: 240,
    pending_balance: 60,
    account_id: 99,
    info_teacher_id: null,
  },
];

describe("StudentsTeachersDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows independent loading states before reads resolve", () => {
    mockListStudents.mockReturnValue(new Promise(() => {}));
    mockListTeachers.mockReturnValue(new Promise(() => {}));

    render(<StudentsTeachersDashboard />);

    expect(
      screen.getByRole("status", { name: /loading students/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("status", { name: /loading teachers/i }),
    ).toBeInTheDocument();
  });

  it("renders all columns, raw numeric values including zero, and neutral null placeholders", async () => {
    mockListStudents.mockResolvedValue({ ok: true, data: sampleStudents });
    mockListTeachers.mockResolvedValue({ ok: true, data: sampleTeachers });

    render(<StudentsTeachersDashboard />);

    const studentsSection = screen.getByRole("region", { name: /^students$/i });
    const teachersSection = screen.getByRole("region", { name: /^teachers$/i });

    expect(
      await within(studentsSection).findByText("Salma Adel"),
    ).toBeInTheDocument();
    expect(
      await within(teachersSection).findByText("Tarek Mansour"),
    ).toBeInTheDocument();

    const studentHeaders = within(studentsSection)
      .getAllByRole("columnheader")
      .map((el) => el.textContent);
    expect(studentHeaders).toEqual([
      "student_id",
      "name",
      "status",
      "balance",
      "account_id",
      "info_student_id",
    ]);

    const teacherHeaders = within(teachersSection)
      .getAllByRole("columnheader")
      .map((el) => el.textContent);
    expect(teacherHeaders).toEqual([
      "teacher_id",
      "name",
      "status",
      "available_balance",
      "pending_balance",
      "account_id",
      "info_teacher_id",
    ]);

    expect(within(studentsSection).getByText("0")).toBeInTheDocument();
    expect(within(studentsSection).getByText("—")).toBeInTheDocument();
    expect(within(studentsSection).queryByText("null")).not.toBeInTheDocument();

    expect(within(teachersSection).getByText("240")).toBeInTheDocument();
    expect(within(teachersSection).getByText("60")).toBeInTheDocument();
    expect(within(teachersSection).getAllByText("—")).toHaveLength(2);
    expect(within(teachersSection).queryByText("null")).not.toBeInTheDocument();
  });

  it("shows empty states when tables return zero rows", async () => {
    mockListStudents.mockResolvedValue({ ok: true, data: [] });
    mockListTeachers.mockResolvedValue({ ok: true, data: [] });

    render(<StudentsTeachersDashboard />);

    expect(await screen.findByText("No students found.")).toBeInTheDocument();
    expect(await screen.findByText("No teachers found.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("isolates a failing section and retries only that section", async () => {
    const user = userEvent.setup();

    mockListStudents
      .mockResolvedValueOnce({
        ok: false,
        error: {
          code: "load_failed",
          message: "Unable to load students. Please try again.",
        },
      })
      .mockResolvedValueOnce({ ok: true, data: sampleStudents });

    mockListTeachers.mockResolvedValue({ ok: true, data: sampleTeachers });

    render(<StudentsTeachersDashboard />);

    const studentsSection = screen.getByRole("region", { name: /^students$/i });
    const teachersSection = screen.getByRole("region", { name: /^teachers$/i });

    expect(
      await within(studentsSection).findByRole("alert"),
    ).toHaveTextContent("Unable to load students. Please try again.");
    expect(
      await within(teachersSection).findByText("Tarek Mansour"),
    ).toBeInTheDocument();

    expect(mockListStudents).toHaveBeenCalledTimes(1);
    expect(mockListTeachers).toHaveBeenCalledTimes(1);

    await user.click(
      within(studentsSection).getByRole("button", { name: /retry/i }),
    );

    expect(
      await within(studentsSection).findByText("Salma Adel"),
    ).toBeInTheDocument();
    expect(mockListStudents).toHaveBeenCalledTimes(2);
    expect(mockListTeachers).toHaveBeenCalledTimes(1);
  });
});
