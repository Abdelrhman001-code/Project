import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppSidebar } from "../app-sidebar";

let mockPathname = "/dashboard";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

describe("AppSidebar", () => {
  beforeEach(() => {
    mockPathname = "/dashboard";
  });

  it("renders Dashboard as the first navigation item with active state on /dashboard", () => {
    render(<AppSidebar />);

    const nav = screen.getByRole("navigation", { name: /main navigation/i });
    const links = within(nav).getAllByRole("link");

    expect(links[0]).toHaveTextContent("Dashboard");
    expect(links[0]).toHaveAttribute("href", "/dashboard");
    expect(links[0]).toHaveAttribute("aria-current", "page");
  });

  it("does not mark Dashboard active on a different route", () => {
    mockPathname = "/other";
    render(<AppSidebar />);

    const link = screen.getByRole("link", { name: "Dashboard" });
    expect(link).not.toHaveAttribute("aria-current");
  });

  it("opens and closes the mobile navigation drawer", async () => {
    const user = userEvent.setup();
    render(<AppSidebar />);

    await user.click(
      screen.getByRole("button", { name: /open navigation menu/i }),
    );

    const dialog = await screen.findByRole("dialog");
    const mobileLink = within(dialog).getByRole("link", { name: "Dashboard" });
    expect(mobileLink).toHaveAttribute("href", "/dashboard");
    expect(mobileLink).toHaveAttribute("aria-current", "page");

    await user.click(
      within(dialog).getByRole("button", { name: /close navigation menu/i }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});
