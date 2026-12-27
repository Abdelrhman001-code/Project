import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StudentsTeachersDashboard } from "../components/students-teachers-dashboard";
import type { DashboardResult, StudentRow, TeacherRow } from "../types";

const mockListStudents = vi.fn<() => Promise<DashboardResult<StudentRow[]>>>();
const mockListTeachers = vi.fn<() => Promise<DashboardResult<TeacherRow[]>>>();
const mockUpdateStudentName =
  vi.fn<(id: number, name: string) => Promise<DashboardResult<StudentRow>>>();
const mockUpdateTeacherName =
  vi.fn<(id: number, name: string) => Promise<DashboardResult<TeacherRow>>>();

vi.mock("../api", () => ({
  listStudents: () => mockListStudents(),
  listTeachers: () => mockListTeachers(),
  updateStudentName: (id: number, name: string) =>
    mockUpdateStudentName(id, name),
  updateTeacherName: (id: number, name: string) =>
    mockUpdateTeacherName(id, name),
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

  it("shows independent loading states without Actions columns before reads resolve", () => {
    mockListStudents.mockReturnValue(new Promise(() => {}));
    mockListTeachers.mockReturnValue(new Promise(() => {}));

    render(<StudentsTeachersDashboard />);

    expect(
      screen.getByRole("status", { name: /loading students/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("status", { name: /loading teachers/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Actions" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /edit/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/read-only view/i)).not.toBeInTheDocument();
  });

  it("renders all columns plus Actions, raw numeric values including zero, and neutral null placeholders", async () => {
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
      "Actions",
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
      "Actions",
    ]);

    expect(
      within(studentsSection).getByRole("button", { name: "Edit Salma Adel" }),
    ).toBeInTheDocument();
    expect(
      within(teachersSection).getByRole("button", { name: "Edit Tarek Mansour" }),
    ).toBeInTheDocument();

    expect(within(studentsSection).getByText("0")).toBeInTheDocument();
    expect(within(studentsSection).getByText("—")).toBeInTheDocument();
    expect(within(studentsSection).queryByText("null")).not.toBeInTheDocument();

    expect(within(teachersSection).getByText("240")).toBeInTheDocument();
    expect(within(teachersSection).getByText("60")).toBeInTheDocument();
    expect(within(teachersSection).getAllByText("—")).toHaveLength(2);
    expect(within(teachersSection).queryByText("null")).not.toBeInTheDocument();
  });

  it("shows empty states without Actions buttons when tables return zero rows", async () => {
    mockListStudents.mockResolvedValue({ ok: true, data: [] });
    mockListTeachers.mockResolvedValue({ ok: true, data: [] });

    render(<StudentsTeachersDashboard />);

    expect(await screen.findByText("No students found.")).toBeInTheDocument();
    expect(await screen.findByText("No teachers found.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /edit/i })).not.toBeInTheDocument();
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
      within(studentsSection).queryByRole("button", { name: /edit/i }),
    ).not.toBeInTheDocument();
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

  it("opens edit dialog with current name and closes on Cancel or Escape without saving", async () => {
    const user = userEvent.setup();
    mockListStudents.mockResolvedValue({ ok: true, data: sampleStudents });
    mockListTeachers.mockResolvedValue({ ok: true, data: sampleTeachers });

    render(<StudentsTeachersDashboard />);

    await user.click(
      await screen.findByRole("button", { name: "Edit Salma Adel" }),
    );

    const dialog = screen.getByRole("dialog", { name: "Edit student name" });
    expect(within(dialog).getByLabelText("Name")).toHaveValue("Salma Adel");

    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: "Edit Tarek Mansour" }),
    );
    expect(
      screen.getByRole("dialog", { name: "Edit teacher name" }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    expect(mockUpdateStudentName).not.toHaveBeenCalled();
    expect(mockUpdateTeacherName).not.toHaveBeenCalled();
  });

  it("rejects empty or whitespace-only names inline without calling update", async () => {
    const user = userEvent.setup();
    mockListStudents.mockResolvedValue({ ok: true, data: sampleStudents });
    mockListTeachers.mockResolvedValue({ ok: true, data: sampleTeachers });

    render(<StudentsTeachersDashboard />);

    await user.click(
      await screen.findByRole("button", { name: "Edit Salma Adel" }),
    );

    const dialog = screen.getByRole("dialog", { name: "Edit student name" });
    const input = within(dialog).getByLabelText("Name");
    await user.clear(input);
    await user.type(input, "   ");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "Name cannot be empty.",
    );
    expect(mockUpdateStudentName).not.toHaveBeenCalled();
  });

  it("trims and saves a student name, updates the row immediately without refetching, and leaves teachers untouched", async () => {
    const user = userEvent.setup();
    mockListStudents.mockResolvedValue({ ok: true, data: sampleStudents });
    mockListTeachers.mockResolvedValue({ ok: true, data: sampleTeachers });
    mockUpdateStudentName.mockResolvedValue({
      ok: true,
      data: { ...sampleStudents[0], name: "Salma Karim" },
    });

    render(<StudentsTeachersDashboard />);

    const studentsSection = screen.getByRole("region", { name: /^students$/i });
    const teachersSection = screen.getByRole("region", { name: /^teachers$/i });

    await user.click(
      await within(studentsSection).findByRole("button", {
        name: "Edit Salma Adel",
      }),
    );

    const dialog = screen.getByRole("dialog", { name: "Edit student name" });
    const input = within(dialog).getByLabelText("Name");
    await user.clear(input);
    await user.type(input, "  Salma Karim  ");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    expect(mockUpdateStudentName).toHaveBeenCalledWith(1, "Salma Karim");
    expect(mockUpdateTeacherName).not.toHaveBeenCalled();
    expect(mockListStudents).toHaveBeenCalledTimes(1);
    expect(mockListTeachers).toHaveBeenCalledTimes(1);

    expect(
      within(studentsSection).getByText("Salma Karim"),
    ).toBeInTheDocument();
    expect(
      within(teachersSection).getByText("Tarek Mansour"),
    ).toBeInTheDocument();
  });

  it("keeps dialog open with entered value and inline error on failed save, allowing retry", async () => {
    const user = userEvent.setup();
    mockListStudents.mockResolvedValue({ ok: true, data: sampleStudents });
    mockListTeachers.mockResolvedValue({ ok: true, data: sampleTeachers });
    mockUpdateTeacherName
      .mockResolvedValueOnce({
        ok: false,
        error: {
          code: "update_failed",
          message: "Unable to save the name. Please try again.",
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: { ...sampleTeachers[0], name: "Tarek Hassan" },
      });

    render(<StudentsTeachersDashboard />);

    const teachersSection = screen.getByRole("region", { name: /^teachers$/i });
    const studentsSection = screen.getByRole("region", { name: /^students$/i });

    await user.click(
      await within(teachersSection).findByRole("button", {
        name: "Edit Tarek Mansour",
      }),
    );

    const dialog = screen.getByRole("dialog", { name: "Edit teacher name" });
    const input = within(dialog).getByLabelText("Name");
    await user.clear(input);
    await user.type(input, "Tarek Hassan");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Unable to save the name. Please try again.",
    );
    expect(input).toHaveValue("Tarek Hassan");
    expect(
      within(teachersSection).getByText("Tarek Mansour"),
    ).toBeInTheDocument();
    expect(
      within(studentsSection).getByText("Salma Adel"),
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(
      within(teachersSection).getByText("Tarek Hassan"),
    ).toBeInTheDocument();
    expect(mockUpdateTeacherName).toHaveBeenCalledTimes(2);
  });

  it("prevents duplicate saves and dismissal while saving", async () => {
    const user = userEvent.setup();
    let resolveSave!: (value: DashboardResult<StudentRow>) => void;

    mockListStudents.mockResolvedValue({ ok: true, data: sampleStudents });
    mockListTeachers.mockResolvedValue({ ok: true, data: sampleTeachers });
    mockUpdateStudentName.mockReturnValue(
      new Promise((resolve) => {
        resolveSave = resolve;
      }),
    );

    render(<StudentsTeachersDashboard />);

    await user.click(
      await screen.findByRole("button", { name: "Edit Salma Adel" }),
    );

    const dialog = screen.getByRole("dialog", { name: "Edit student name" });
    const input = within(dialog).getByLabelText("Name");
    await user.clear(input);
    await user.type(input, "Salma Updated");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(within(dialog).getByRole("button", { name: /saving/i })).toBeDisabled();
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(
      within(dialog).getByRole("button", { name: "Close dialog" }),
    ).toBeDisabled();
    expect(input).toBeDisabled();

    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mockUpdateStudentName).toHaveBeenCalledTimes(1);

    resolveSave({
      ok: true,
      data: { ...sampleStudents[0], name: "Salma Updated" },
    });

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Salma Updated")).toBeInTheDocument();
  });
});
