import type { ReactElement } from "react";
import { cloneElement } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StudentAnalyticsView } from "../components/student-analytics-view";
import type { AnalyticsResult, StudentAnalyticsData } from "../types";

const mockLoadAnalytics =
  vi.fn<() => Promise<AnalyticsResult<StudentAnalyticsData>>>();

vi.mock("../api", () => ({
  loadAnalytics: () => mockLoadAnalytics(),
}));

vi.mock("recharts", async () => {
  const actual = await vi.importActual<typeof import("recharts")>("recharts");
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactElement }) =>
      cloneElement(children, {
        width: 320,
        height: 220,
      } as Record<string, unknown>),
  };
});

let reducedMotionMatches = false;

function installMatchMediaMock(matches: boolean) {
  reducedMotionMatches = matches;
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)" && reducedMotionMatches,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

const sampleAnalytics: StudentAnalyticsData = {
  totalStudents: 4,
  statusBreakdown: [
    {
      label: "Active",
      count: 3,
      percentage: 75,
      description: "Students currently marked as active.",
    },
    {
      label: "Inactive",
      count: 1,
      percentage: 25,
      description: "Students currently marked as inactive.",
    },
    {
      label: "Other",
      count: 0,
      percentage: 0,
      description: "Students with a missing or unrecognized status.",
    },
  ],
  balanceBreakdown: [
    {
      label: "0–200",
      count: 2,
      percentage: 50,
      description: "Students with a balance from 0 up to 200 (exclusive).",
    },
    {
      label: "200–500",
      count: 1,
      percentage: 25,
      description: "Students with a balance from 200 up to 500 (exclusive).",
    },
    {
      label: "500–1000",
      count: 1,
      percentage: 25,
      description: "Students with a balance from 500 up to 1000 (exclusive).",
    },
    {
      label: "1000+",
      count: 0,
      percentage: 0,
      description: "Students with a balance of 1000 or more.",
    },
    {
      label: "Other",
      count: 0,
      percentage: 0,
      description: "Students with a missing, negative, or non-finite balance.",
    },
  ],
  genderBreakdown: [
    {
      label: "Male",
      count: 2,
      percentage: 50,
      description: "Students recorded as male in student info.",
    },
    {
      label: "Female",
      count: 2,
      percentage: 50,
      description: "Students recorded as female in student info.",
    },
    {
      label: "Other",
      count: 0,
      percentage: 0,
      description: "Students with missing, unmatched, or other gender info.",
    },
  ],
  cityBreakdown: [
    {
      label: "Giza",
      count: 3,
      percentage: 75,
      description: "Students whose address lists Giza.",
    },
    {
      label: "<img src=x onerror=alert(1)>",
      count: 1,
      percentage: 25,
      description: "Students whose address lists <img src=x onerror=alert(1)>.",
    },
  ],
};

const emptyAnalytics: StudentAnalyticsData = {
  totalStudents: 0,
  statusBreakdown: sampleAnalytics.statusBreakdown.map((s) => ({
    ...s,
    count: 0,
    percentage: 0,
  })),
  balanceBreakdown: sampleAnalytics.balanceBreakdown.map((s) => ({
    ...s,
    count: 0,
    percentage: 0,
  })),
  genderBreakdown: sampleAnalytics.genderBreakdown.map((s) => ({
    ...s,
    count: 0,
    percentage: 0,
  })),
  cityBreakdown: [],
};

describe("StudentAnalyticsView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installMatchMediaMock(true);
  });

  it("shows loading skeleton before analytics load completes", () => {
    mockLoadAnalytics.mockReturnValue(new Promise(() => {}));

    render(<StudentAnalyticsView />);

    expect(
      screen.getByRole("status", { name: /loading student analytics/i }),
    ).toBeInTheDocument();
  });

  it("shows error with working Retry button and never displays partial numbers on failure", async () => {
    const user = userEvent.setup();
    mockLoadAnalytics
      .mockResolvedValueOnce({
        ok: false,
        error: {
          code: "load_failed",
          message: "Unable to load student analytics. Please try again.",
        },
      })
      .mockResolvedValueOnce({ ok: true, data: sampleAnalytics });

    render(<StudentAnalyticsView />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to load student analytics. Please try again.",
    );
    expect(screen.queryByTestId("total-students-kpi")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /retry/i }));

    expect(await screen.findByTestId("total-students-kpi")).toHaveTextContent(
      "4",
    );
    expect(mockLoadAnalytics).toHaveBeenCalledTimes(2);
  });

  it("shows zeroed empty state with no error or NaN when there are zero students", async () => {
    mockLoadAnalytics.mockResolvedValue({ ok: true, data: emptyAnalytics });

    render(<StudentAnalyticsView />);

    expect(await screen.findByTestId("total-students-kpi")).toHaveTextContent(
      "0",
    );
    expect(screen.getByText("No students found.")).toBeInTheDocument();
    expect(screen.getByText("No city data yet.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
  });

  it("renders all four breakdown cards, shows tooltip on legend hover/focus, and renders city text safely", async () => {
    const user = userEvent.setup();
    mockLoadAnalytics.mockResolvedValue({ ok: true, data: sampleAnalytics });

    const { container } = render(<StudentAnalyticsView />);

    expect(await screen.findByTestId("total-students-kpi")).toHaveTextContent(
      "4",
    );

    const statusCard = screen.getByRole("region", {
      name: /active vs inactive/i,
    });
    const balanceCard = screen.getByRole("region", { name: /^balance$/i });
    const genderCard = screen.getByRole("region", { name: /^gender$/i });
    const citiesCard = screen.getByRole("region", { name: /^cities$/i });

    expect(statusCard).toBeInTheDocument();
    expect(balanceCard).toBeInTheDocument();
    expect(genderCard).toBeInTheDocument();
    expect(citiesCard).toBeInTheDocument();

    // City HTML-like input must render strictly as plain text with zero injected <img> elements.
    expect(container.querySelector("img")).not.toBeInTheDocument();
    const unsafeCityButton = within(citiesCard).getByRole("button", {
      name: /<img src=x onerror=alert\(1\)>/i,
    });
    await user.hover(unsafeCityButton);
    expect(unsafeCityButton).toHaveAttribute("data-active", "true");
    const cityTooltip = within(citiesCard).getByRole("tooltip");
    expect(cityTooltip).toHaveTextContent("<img src=x onerror=alert(1)>");
    expect(cityTooltip).toHaveTextContent("1 student");
    expect(cityTooltip).toHaveTextContent("25.0%");

    // Keyboard focus highlights legend item and displays tooltip with count, percentage, and description.
    const activeButton = within(statusCard).getByRole("button", {
      name: /^active:/i,
    });
    fireEvent.focus(activeButton);
    expect(activeButton).toHaveAttribute("data-active", "true");
    const statusTooltip = within(statusCard).getByRole("tooltip");
    expect(statusTooltip).toHaveTextContent("Active");
    expect(statusTooltip).toHaveTextContent("3 students");
    expect(statusTooltip).toHaveTextContent("75.0%");
    expect(statusTooltip).toHaveTextContent(
      "Students currently marked as active.",
    );

    // Balance vertical bar legend interaction.
    const balanceButton = within(balanceCard).getByRole("button", {
      name: /^0–200:/i,
    });
    await user.hover(balanceButton);
    const balanceTooltip = within(balanceCard).getByRole("tooltip");
    expect(balanceTooltip).toHaveTextContent("0–200");
    expect(balanceTooltip).toHaveTextContent("2 students");
    expect(balanceTooltip).toHaveTextContent("50.0%");

    // Gender donut legend interaction.
    const femaleButton = within(genderCard).getByRole("button", {
      name: /^female:/i,
    });
    fireEvent.focus(femaleButton);
    const genderTooltip = within(genderCard).getByRole("tooltip");
    expect(genderTooltip).toHaveTextContent("Female");
    expect(genderTooltip).toHaveTextContent("2 students");
    expect(genderTooltip).toHaveTextContent("50.0%");
  });

  it("renders final KPI immediately when reduced motion is enabled", async () => {
    installMatchMediaMock(true);
    mockLoadAnalytics.mockResolvedValue({ ok: true, data: sampleAnalytics });

    render(<StudentAnalyticsView />);

    const kpi = await screen.findByTestId("total-students-kpi");
    expect(kpi).toHaveTextContent("4");
  });
});
