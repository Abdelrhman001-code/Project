import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppSidebar } from "../app-sidebar";

let mockPathname = "/dashboard";
const mockReplace = vi.fn();
const mockRefresh = vi.fn();
const mockSignOut = vi.fn();
const mockDeleteAccount = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({
    replace: mockReplace,
    refresh: mockRefresh,
  }),
}));

vi.mock("@/features/auth/api", () => ({
  signOut: () => mockSignOut(),
  deleteAccount: () => mockDeleteAccount(),
}));

describe("AppSidebar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = "/dashboard";
  });

  it("renders Dashboard first and Analytics second with active state on /dashboard", () => {
    render(<AppSidebar />);

    const nav = screen.getByRole("navigation", { name: /main navigation/i });
    const links = within(nav).getAllByRole("link");

    expect(links).toHaveLength(2);
    expect(links[0]).toHaveTextContent("Dashboard");
    expect(links[0]).toHaveAttribute("href", "/dashboard");
    expect(links[0]).toHaveAttribute("aria-current", "page");
    expect(links[1]).toHaveTextContent("Analytics");
    expect(links[1]).toHaveAttribute("href", "/analytics");
    expect(links[1]).not.toHaveAttribute("aria-current");
  });

  it("marks Analytics active only on /analytics", () => {
    mockPathname = "/analytics";
    render(<AppSidebar />);

    const nav = screen.getByRole("navigation", { name: /main navigation/i });
    const dashboardLink = within(nav).getByRole("link", { name: "Dashboard" });
    const analyticsLink = within(nav).getByRole("link", { name: "Analytics" });

    expect(dashboardLink).not.toHaveAttribute("aria-current");
    expect(analyticsLink).toHaveAttribute("href", "/analytics");
    expect(analyticsLink).toHaveAttribute("aria-current", "page");
  });

  it("does not mark Dashboard or Analytics active on a different route", () => {
    mockPathname = "/other";
    render(<AppSidebar />);

    expect(
      screen.getByRole("link", { name: "Dashboard" }),
    ).not.toHaveAttribute("aria-current");
    expect(
      screen.getByRole("link", { name: "Analytics" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("opens and closes the mobile navigation drawer with Dashboard and Analytics", async () => {
    const user = userEvent.setup();
    mockPathname = "/analytics";
    render(<AppSidebar />);

    await user.click(
      screen.getByRole("button", { name: /open navigation menu/i }),
    );

    const dialog = await screen.findByRole("dialog");
    const mobileLinks = within(dialog).getAllByRole("link");
    expect(mobileLinks).toHaveLength(2);
    expect(mobileLinks[0]).toHaveTextContent("Dashboard");
    expect(mobileLinks[0]).toHaveAttribute("href", "/dashboard");
    expect(mobileLinks[0]).not.toHaveAttribute("aria-current");
    expect(mobileLinks[1]).toHaveTextContent("Analytics");
    expect(mobileLinks[1]).toHaveAttribute("href", "/analytics");
    expect(mobileLinks[1]).toHaveAttribute("aria-current", "page");

    await user.click(
      within(dialog).getByRole("button", { name: /close navigation menu/i }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("opens settings popover from gear button and signs out to /login", async () => {
    const user = userEvent.setup();
    mockSignOut.mockResolvedValue({ ok: true, data: undefined });
    render(<AppSidebar />);

    await user.click(screen.getByRole("button", { name: /account settings/i }));
    await user.click(await screen.findByRole("button", { name: /^sign out$/i }));

    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalledTimes(1);
      expect(mockReplace).toHaveBeenCalledWith("/login");
      expect(mockRefresh).toHaveBeenCalledTimes(1);
    });
  });

  it("opens delete confirmation dialog, cancels cleanly, and redirects on confirmed deletion", async () => {
    const user = userEvent.setup();
    mockDeleteAccount.mockResolvedValue({ ok: true, data: undefined });
    render(<AppSidebar />);

    await user.click(screen.getByRole("button", { name: /account settings/i }));
    await user.click(
      await screen.findByRole("button", { name: /delete account/i }),
    );

    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: /cancel/i }));
    expect(mockDeleteAccount).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /account settings/i }));
    await user.click(
      await screen.findByRole("button", { name: /delete account/i }),
    );

    const confirmDialog = await screen.findByRole("dialog");
    await user.click(
      within(confirmDialog).getByRole("button", { name: /confirm delete/i }),
    );

    await waitFor(() => {
      expect(mockDeleteAccount).toHaveBeenCalledTimes(1);
      expect(mockReplace).toHaveBeenCalledWith("/login");
      expect(mockRefresh).toHaveBeenCalledTimes(1);
    });
  });

  it("shows error and does not redirect when account deletion fails", async () => {
    const user = userEvent.setup();
    mockDeleteAccount.mockResolvedValue({
      ok: false,
      status: 500,
      error: {
        code: "unknown",
        message: "We couldn't delete your account. Please try again.",
      },
    });
    render(<AppSidebar />);

    await user.click(screen.getByRole("button", { name: /account settings/i }));
    await user.click(
      await screen.findByRole("button", { name: /delete account/i }),
    );

    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: /confirm delete/i }),
    );

    expect(
      await within(dialog).findByRole("alert"),
    ).toHaveTextContent("We couldn't delete your account. Please try again.");
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
