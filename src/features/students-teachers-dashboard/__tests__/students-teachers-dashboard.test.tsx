import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StudentsTeachersDashboard } from "../components/students-teachers-dashboard";
import type {
  DashboardResult,
  PageResult,
  StudentRow,
  TeacherRow,
} from "../types";

const mockListStudents =
  vi.fn<(offset?: number) => Promise<DashboardResult<PageResult<StudentRow>>>>();
const mockListTeachers =
  vi.fn<(offset?: number) => Promise<DashboardResult<PageResult<TeacherRow>>>>();
const mockUpdateStudentName =
  vi.fn<(id: number, name: string) => Promise<DashboardResult<StudentRow>>>();
const mockUpdateTeacherName =
  vi.fn<(id: number, name: string) => Promise<DashboardResult<TeacherRow>>>();

vi.mock("../api", () => ({
  listStudents: (offset?: number) => mockListStudents(offset),
  listTeachers: (offset?: number) => mockListTeachers(offset),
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

function makeStudents(count: number, startId = 1): StudentRow[] {
  return Array.from({ length: count }, (_, idx) => ({
    student_id: startId + idx,
    name: `Student ${startId + idx}`,
    status: "active",
    balance: idx,
    account_id: null,
    info_student_id: startId + idx,
  }));
}

function makeTeachers(count: number, startId = 1): TeacherRow[] {
  return Array.from({ length: count }, (_, idx) => ({
    teacher_id: startId + idx,
    name: `Teacher ${startId + idx}`,
    status: "active",
    available_balance: 100,
    pending_balance: 0,
    account_id: null,
    info_teacher_id: startId + idx,
  }));
}

describe("StudentsTeachersDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows independent loading states without Actions columns or Load more buttons before reads resolve", () => {
    mockListStudents.mockReturnValue(new Promise(() => {}));
    mockListTeachers.mockReturnValue(new Promise(() => {}));

    render(<StudentsTeachersDashboard />);

    expect(
      screen.getByRole("status", { name: /loading students/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("status", { name: /loading teachers/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("columnheader", { name: "Actions" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /edit/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /load more/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/read-only view/i)).not.toBeInTheDocument();
  });

  it("renders all columns plus Actions, raw numeric values including zero, and neutral null placeholders", async () => {
    mockListStudents.mockResolvedValue({
      ok: true,
      data: { rows: sampleStudents, hasMore: false },
    });
    mockListTeachers.mockResolvedValue({
      ok: true,
      data: { rows: sampleTeachers, hasMore: false },
    });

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
      within(teachersSection).getByRole("button", {
        name: "Edit Tarek Mansour",
      }),
    ).toBeInTheDocument();

    expect(within(studentsSection).getByText("0")).toBeInTheDocument();
    expect(within(studentsSection).getByText("—")).toBeInTheDocument();
    expect(within(studentsSection).queryByText("null")).not.toBeInTheDocument();

    expect(within(teachersSection).getByText("240")).toBeInTheDocument();
    expect(within(teachersSection).getByText("60")).toBeInTheDocument();
    expect(within(teachersSection).getAllByText("—")).toHaveLength(2);
    expect(within(teachersSection).queryByText("null")).not.toBeInTheDocument();

    expect(
      screen.queryByRole("button", { name: /load more/i }),
    ).not.toBeInTheDocument();
  });

  it("shows empty states without Actions or Load more buttons when tables return zero rows", async () => {
    mockListStudents.mockResolvedValue({
      ok: true,
      data: { rows: [], hasMore: false },
    });
    mockListTeachers.mockResolvedValue({
      ok: true,
      data: { rows: [], hasMore: false },
    });

    render(<StudentsTeachersDashboard />);

    expect(await screen.findByText("No students found.")).toBeInTheDocument();
    expect(await screen.findByText("No teachers found.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /edit/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /load more/i }),
    ).not.toBeInTheDocument();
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
      .mockResolvedValueOnce({
        ok: true,
        data: { rows: sampleStudents, hasMore: false },
      });

    mockListTeachers.mockResolvedValue({
      ok: true,
      data: { rows: sampleTeachers, hasMore: false },
    });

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
      within(studentsSection).queryByRole("button", { name: /load more/i }),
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

  it("shows first 20 rows, appends the next 20 on Load more independently, and hides button when no more rows exist", async () => {
    const user = userEvent.setup();

    mockListStudents
      .mockResolvedValueOnce({
        ok: true,
        data: { rows: makeStudents(20, 1), hasMore: true },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: { rows: makeStudents(20, 21), hasMore: false },
      });
    mockListTeachers.mockResolvedValueOnce({
      ok: true,
      data: { rows: makeTeachers(20, 1), hasMore: true },
    });

    render(<StudentsTeachersDashboard />);

    const studentsSection = screen.getByRole("region", { name: /^students$/i });
    const teachersSection = screen.getByRole("region", { name: /^teachers$/i });

    expect(
      await within(studentsSection).findByText("Student 1"),
    ).toBeInTheDocument();
    expect(
      await within(teachersSection).findByText("Teacher 1"),
    ).toBeInTheDocument();

    expect(
      within(studentsSection).getAllByRole("row"),
    ).toHaveLength(21); // 1 header + 20 body rows
    expect(
      within(teachersSection).getAllByRole("row"),
    ).toHaveLength(21);

    await user.click(
      within(studentsSection).getByRole("button", { name: "Load more" }),
    );

    expect(
      await within(studentsSection).findByText("Student 40"),
    ).toBeInTheDocument();
    expect(within(studentsSection).getAllByRole("row")).toHaveLength(41);
    expect(
      within(studentsSection).queryByRole("button", { name: /load more/i }),
    ).not.toBeInTheDocument();

    // Teachers section is untouched
    expect(mockListStudents).toHaveBeenNthCalledWith(1, 0);
    expect(mockListStudents).toHaveBeenNthCalledWith(2, 20);
    expect(mockListTeachers).toHaveBeenCalledTimes(1);
    expect(within(teachersSection).getAllByRole("row")).toHaveLength(21);
    expect(
      within(teachersSection).getByRole("button", { name: "Load more" }),
    ).toBeInTheDocument();
  });

  it("disables Load more with a loading indicator while fetching, keeps loaded rows usable, and preserves concurrent name edits", async () => {
    const user = userEvent.setup();
    let resolveNextPage!: (
      value: DashboardResult<PageResult<StudentRow>>,
    ) => void;

    mockListStudents
      .mockResolvedValueOnce({
        ok: true,
        data: { rows: makeStudents(20, 1), hasMore: true },
      })
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveNextPage = resolve;
        }),
      );
    mockListTeachers.mockResolvedValueOnce({
      ok: true,
      data: { rows: sampleTeachers, hasMore: false },
    });
    mockUpdateStudentName.mockResolvedValueOnce({
      ok: true,
      data: { ...makeStudents(1, 1)[0], name: "Student 1 Edited" },
    });

    render(<StudentsTeachersDashboard />);

    const studentsSection = screen.getByRole("region", { name: /^students$/i });
    await within(studentsSection).findByText("Student 1");

    const loadMoreBtn = within(studentsSection).getByRole("button", {
      name: "Load more",
    });
    await user.click(loadMoreBtn);

    const loadingBtn = within(studentsSection).getByRole("button", {
      name: /loading/i,
    });
    expect(loadingBtn).toBeDisabled();
    expect(loadingBtn).toHaveAttribute("aria-busy", "true");
    await user.click(loadingBtn);
    expect(mockListStudents).toHaveBeenCalledTimes(2);

    // Edit an already loaded row while page 2 is still in flight
    await user.click(
      within(studentsSection).getByRole("button", { name: "Edit Student 1" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Edit student name" });
    const input = within(dialog).getByLabelText("Name");
    await user.clear(input);
    await user.type(input, "Student 1 Edited");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(
      within(studentsSection).getByText("Student 1 Edited"),
    ).toBeInTheDocument();

    // Now page 2 resolves — edit must survive
    resolveNextPage({
      ok: true,
      data: { rows: makeStudents(5, 21), hasMore: false },
    });

    expect(
      await within(studentsSection).findByText("Student 25"),
    ).toBeInTheDocument();
    expect(
      within(studentsSection).getByText("Student 1 Edited"),
    ).toBeInTheDocument();
    expect(within(studentsSection).getAllByRole("row")).toHaveLength(26);
  });

  it("shows generic inline error with Retry on failed Load more for students and teachers without losing loaded rows or duplicating on retry", async () => {
    const user = userEvent.setup();
    const firstStudents = makeStudents(20, 1);
    const firstTeachers = makeTeachers(20, 1);

    mockListStudents
      .mockResolvedValueOnce({
        ok: true,
        data: { rows: firstStudents, hasMore: true },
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
        data: {
          rows: [firstStudents[19], ...makeStudents(3, 21)],
          hasMore: false,
        },
      });

    mockListTeachers
      .mockResolvedValueOnce({
        ok: true,
        data: { rows: firstTeachers, hasMore: true },
      })
      .mockResolvedValueOnce({
        ok: false,
        error: {
          code: "load_failed",
          message: "Unable to load more teachers. Please try again.",
        },
      });

    render(<StudentsTeachersDashboard />);

    const studentsSection = screen.getByRole("region", { name: /^students$/i });
    const teachersSection = screen.getByRole("region", { name: /^teachers$/i });

    await within(studentsSection).findByText("Student 20");
    await within(teachersSection).findByText("Teacher 20");

    await user.click(
      within(studentsSection).getByRole("button", { name: "Load more" }),
    );
    expect(
      await within(studentsSection).findByRole("alert"),
    ).toHaveTextContent("Unable to load more students. Please try again.");
    expect(within(studentsSection).getAllByRole("row")).toHaveLength(21);
    expect(
      within(studentsSection).getByRole("button", { name: "Edit Student 1" }),
    ).toBeEnabled();

    await user.click(
      within(teachersSection).getByRole("button", { name: "Load more" }),
    );
    expect(
      await within(teachersSection).findByRole("alert"),
    ).toHaveTextContent("Unable to load more teachers. Please try again.");
    expect(within(teachersSection).getAllByRole("row")).toHaveLength(21);

    // Retry students — uses offset 20 and does not duplicate Student 20
    await user.click(
      within(studentsSection).getByRole("button", { name: /retry/i }),
    );
    expect(
      await within(studentsSection).findByText("Student 23"),
    ).toBeInTheDocument();
    expect(within(studentsSection).getAllByRole("row")).toHaveLength(24);
    expect(
      within(studentsSection).getAllByText("Student 20"),
    ).toHaveLength(1);
    expect(mockListStudents).toHaveBeenNthCalledWith(2, 20);
    expect(mockListStudents).toHaveBeenNthCalledWith(3, 20);
    expect(
      within(studentsSection).queryByRole("alert"),
    ).not.toBeInTheDocument();
  });

  it("opens edit dialog with current name and closes on Cancel or Escape without saving", async () => {
    const user = userEvent.setup();
    mockListStudents.mockResolvedValue({
      ok: true,
      data: { rows: sampleStudents, hasMore: false },
    });
    mockListTeachers.mockResolvedValue({
      ok: true,
      data: { rows: sampleTeachers, hasMore: false },
    });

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
    mockListStudents.mockResolvedValue({
      ok: true,
      data: { rows: sampleStudents, hasMore: false },
    });
    mockListTeachers.mockResolvedValue({
      ok: true,
      data: { rows: sampleTeachers, hasMore: false },
    });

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
    mockListStudents.mockResolvedValue({
      ok: true,
      data: { rows: sampleStudents, hasMore: false },
    });
    mockListTeachers.mockResolvedValue({
      ok: true,
      data: { rows: sampleTeachers, hasMore: false },
    });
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
    mockListStudents.mockResolvedValue({
      ok: true,
      data: { rows: sampleStudents, hasMore: false },
    });
    mockListTeachers.mockResolvedValue({
      ok: true,
      data: { rows: sampleTeachers, hasMore: false },
    });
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

    mockListStudents.mockResolvedValue({
      ok: true,
      data: { rows: sampleStudents, hasMore: false },
    });
    mockListTeachers.mockResolvedValue({
      ok: true,
      data: { rows: sampleTeachers, hasMore: false },
    });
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

    expect(
      within(dialog).getByRole("button", { name: /saving/i }),
    ).toBeDisabled();
    expect(
      within(dialog).getByRole("button", { name: "Cancel" }),
    ).toBeDisabled();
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
