import React from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Navbar from "@/components/Navbar";

const mockUsePathname = vi.fn<() => string>();
const mockCreateSupabaseBrowserClient = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    onClick,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a
      href={href}
      onClick={(e) => {
        e.preventDefault();
        onClick?.(e);
      }}
      {...props}
    >
      {children}
    </a>
  ),
}));

vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: () => mockCreateSupabaseBrowserClient(),
}));

describe("Navbar auth navigation", () => {
  beforeEach(() => {
    mockUsePathname.mockReturnValue("/");
    mockCreateSupabaseBrowserClient.mockReturnValue(null);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("renders Sign In link on the desktop header when signed out", () => {
    render(<Navbar />);

    const signInLinks = screen.getAllByRole("link", { name: "Sign In" });
    expect(signInLinks).toHaveLength(1);
    expect(signInLinks[0]?.getAttribute("href")).toBe("/auth/login");
  });

  it("preserves ?next param for Sign In when on /prep routes", () => {
    mockUsePathname.mockReturnValue("/prep/previous-papers");
    render(<Navbar />);

    const signInLink = screen.getByRole("link", { name: "Sign In" });
    expect(signInLink.getAttribute("href")).toBe(
      "/auth/login?next=%2Fprep%2Fprevious-papers"
    );
  });

  it("renders AuthNavButton inside the mobile drawer and closes the drawer when Sign In is clicked", () => {
    render(<Navbar />);

    const toggleButton = screen.getByRole("button", { name: "Toggle Menu" });
    expect(toggleButton.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(toggleButton);
    expect(toggleButton.getAttribute("aria-expanded")).toBe("true");

    const drawer = document.getElementById("mobile-navigation-drawer");
    expect(drawer).not.toBeNull();

    const drawerSignIn = within(drawer!).getByRole("link", { name: "Sign In" });
    expect(drawerSignIn.getAttribute("href")).toBe("/auth/login");

    fireEvent.click(drawerSignIn);
    expect(document.getElementById("mobile-navigation-drawer")).toBeNull();
    expect(toggleButton.getAttribute("aria-expanded")).toBe("false");
  });

  it("renders signed-in user email and Sign Out form in both header and mobile drawer", async () => {
    const unsubscribe = vi.fn();
    mockCreateSupabaseBrowserClient.mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { email: "aspirant@mpsc.ai" } },
        }),
        onAuthStateChange: vi.fn().mockReturnValue({
          data: { subscription: { unsubscribe } },
        }),
      },
    });

    render(<Navbar />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Sign Out" })).toBeTruthy();
    });
    expect(screen.getByText("aspirant@mpsc.ai")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Toggle Menu" }));
    const drawer = document.getElementById("mobile-navigation-drawer");
    expect(drawer).not.toBeNull();

    expect(await within(drawer!).findByText("aspirant@mpsc.ai")).toBeTruthy();
    const drawerSignOut = await within(drawer!).findByRole("button", {
      name: "Sign Out",
    });
    expect(drawerSignOut.closest("form")?.getAttribute("action")).toBe(
      "/api/auth/signout"
    );
    expect(drawerSignOut.className).toContain("shrink-0");
    expect(drawerSignOut.className).toContain("whitespace-nowrap");
    expect(drawerSignOut.closest("form")?.className).toContain("min-w-0");

    const headerSignOut = screen.getAllByRole("button", { name: "Sign Out" })[0]!;
    expect(headerSignOut.className).toContain("shrink-0");
    expect(headerSignOut.className).toContain("whitespace-nowrap");
    expect(document.querySelector("header")?.className).toContain("overflow-x-clip");
    expect(document.querySelector('nav[aria-label="Main Navigation"]')?.className).toContain("min-w-0");
  });
});
