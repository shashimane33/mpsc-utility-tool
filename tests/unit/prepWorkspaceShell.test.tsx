import React from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PrepWorkspaceShell } from "@/features/prep/components/PrepWorkspaceShell";

const mockUsePathname = vi.fn<() => string>();

vi.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe("PrepWorkspaceShell", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockUsePathname.mockReturnValue("/prep/my-preparation");
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("renders sidebar, mobile sub-nav, and breadcrumb on Prep workspace routes", () => {
    render(
      <PrepWorkspaceShell>
        <div>Workspace Body</div>
      </PrepWorkspaceShell>
    );

    const sidebar = screen.getByLabelText("Prep Workspace Sidebar");
    expect(within(sidebar).getByRole("link", { name: "Overview" })).toBeTruthy();
    expect(within(sidebar).getByRole("link", { name: "Previous Papers" })).toBeTruthy();
    expect(within(sidebar).getByRole("link", { name: "Custom Practice" })).toBeTruthy();
    expect(within(sidebar).getByRole("link", { name: "My Preparation" })).toBeTruthy();
    expect(within(sidebar).getByRole("link", { name: "Mistake Notebook" })).toBeTruthy();
    expect(within(sidebar).getByRole("link", { name: "Bookmarks" })).toBeTruthy();

    const mobileNav = screen.getByRole("navigation", { name: "MPSC Prep Navigation" });
    expect(within(mobileNav).getByRole("link", { name: "My Preparation" }).getAttribute("aria-current")).toBe("page");
    expect(within(mobileNav).getByText("My Prep")).toBeTruthy();
    expect(within(mobileNav).getByText("Papers")).toBeTruthy();
    expect(within(mobileNav).getByTestId("prep-mobile-nav-fade")).toBeTruthy();
    expect(mobileNav.querySelector(".overflow-x-auto.pr-10")).not.toBeNull();

    const breadcrumb = screen.getByLabelText("Breadcrumb");
    expect(breadcrumb.textContent).toContain("MPSC Prep");
    expect(breadcrumb.textContent).toContain("My Preparation");

    // Collapse sidebar persists to localStorage
    const collapseBtn = screen.getByRole("button", { name: "Collapse sidebar" });
    fireEvent.click(collapseBtn);
    expect(window.localStorage.getItem("mpsc_prep_sidebar_collapsed")).toBe("1");
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeTruthy();
  });

  it("renders full-width without sidebar on /prep/attempts/* and /prep/sample", () => {
    mockUsePathname.mockReturnValue("/prep/attempts/att-1");
    const { rerender } = render(
      <PrepWorkspaceShell>
        <div>Attempt Runner</div>
      </PrepWorkspaceShell>
    );
    expect(screen.queryByLabelText("Prep Workspace Sidebar")).toBeNull();
    expect(screen.getByText("Attempt Runner")).toBeTruthy();

    mockUsePathname.mockReturnValue("/prep/sample");
    rerender(
      <PrepWorkspaceShell>
        <div>Guest Sample</div>
      </PrepWorkspaceShell>
    );
    expect(screen.queryByLabelText("Prep Workspace Sidebar")).toBeNull();
    expect(screen.getByText("Guest Sample")).toBeTruthy();
  });
});
