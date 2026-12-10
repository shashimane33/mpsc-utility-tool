import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { BrandLogo } from "@/components/BrandLogo";
import { publishPrepMe } from "@/features/prep/components/OnboardingModal";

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

describe("Navbar decluttered navigation & Avatar ring", () => {
  beforeEach(() => {
    mockUsePathname.mockReturnValue("/");
    mockCreateSupabaseBrowserClient.mockReturnValue(null);
    publishPrepMe(null);
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    cleanup();
    publishPrepMe(null);
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("renders 4 top-level desktop items and Free Tools dropdown", () => {
    render(<Navbar />);

    const nav = document.querySelector('nav[aria-label="Main Navigation"]')!;
    expect(nav.className).toContain("min-w-0");
    expect(within(nav as HTMLElement).getByRole("link", { name: "MPSC Prep" })).toBeTruthy();
    expect(within(nav as HTMLElement).getByRole("link", { name: "Cut-Offs" })).toBeTruthy();
    expect(within(nav as HTMLElement).getByRole("link", { name: "Booklist" })).toBeTruthy();

    const toolsBtn = within(nav as HTMLElement).getByRole("button", {
      name: /Free Tools/i,
    });
    expect(toolsBtn.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toolsBtn);
    expect(toolsBtn.getAttribute("aria-expanded")).toBe("true");

    const menu = screen.getByRole("menu", { name: "Free Tools" });
    expect(within(menu).getByRole("menuitem", { name: "Photo Resizer" })).toBeTruthy();
    expect(within(menu).getByRole("menuitem", { name: "OMR Sheet" })).toBeTruthy();
    expect(within(menu).getByRole("menuitem", { name: "Typing Test" })).toBeTruthy();
    expect(within(menu).getByRole("menuitem", { name: "Eligibility" })).toBeTruthy();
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

  it("renders all links and AuthNavButton inside the mobile drawer", () => {
    render(<Navbar />);

    const toggleButton = screen.getByRole("button", { name: "Toggle Menu" });
    expect(toggleButton.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(toggleButton);
    expect(toggleButton.getAttribute("aria-expanded")).toBe("true");

    const drawer = document.getElementById("mobile-navigation-drawer");
    expect(drawer).not.toBeNull();

    expect(within(drawer!).getByRole("link", { name: "Photo Resizer" })).toBeTruthy();
    const drawerSignIn = within(drawer!).getByRole("link", { name: "Sign In" });
    expect(drawerSignIn.getAttribute("href")).toBe("/auth/login");

    fireEvent.click(drawerSignIn);
    expect(document.getElementById("mobile-navigation-drawer")).toBeNull();
    expect(toggleButton.getAttribute("aria-expanded")).toBe("false");
  });

  it("renders Avatar completion ring and floating dropdown when signed in", async () => {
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
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          profileCompletionPercent: 60,
          displayName: "Aarav Deshmukh",
          avatarKey: "saffron",
        }),
      })
    );

    render(<Navbar />);

    const avatarBtn = await screen.findByRole("button", {
      name: /Account menu \(60% profile complete\)/i,
    });
    expect(avatarBtn.getAttribute("aria-expanded")).toBe("false");
    expect(document.querySelector("header")?.className).toContain("overflow-x-clip");

    fireEvent.click(avatarBtn);
    const dropdown = screen.getByRole("menu", { name: "Account navigation" });
    expect(within(dropdown).getByText("Aarav Deshmukh")).toBeTruthy();
    expect(within(dropdown).getByText("Profile 60% complete")).toBeTruthy();
    expect(within(dropdown).getByRole("menuitem", { name: "My Profile" })).toBeTruthy();
    expect(within(dropdown).getByRole("menuitem", { name: "My Preparation" })).toBeTruthy();
    expect(within(dropdown).getByRole("menuitem", { name: "Bookmarks" })).toBeTruthy();

    const signOutBtn = within(dropdown).getByRole("button", { name: "Sign Out" });
    expect(signOutBtn.closest("form")?.getAttribute("action")).toBe(
      "/api/auth/signout"
    );

    // Escape closes dropdown
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("menu", { name: "Account navigation" })).toBeNull();
    });

    // Mobile drawer also shows profile summary + Sign Out
    fireEvent.click(screen.getByRole("button", { name: "Toggle Menu" }));
    const drawer = document.getElementById("mobile-navigation-drawer")!;
    expect(await within(drawer).findByText("Profile 60% complete")).toBeTruthy();
    expect(within(drawer).getByRole("button", { name: "Sign Out" })).toBeTruthy();
  });

  it("deduplicates /api/prep/me across INITIAL_SESSION and mobile drawer mounts", async () => {
    const unsubscribe = vi.fn();
    mockCreateSupabaseBrowserClient.mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { email: "aspirant@mpsc.ai" } },
        }),
        onAuthStateChange: vi.fn((cb: (event: string, session: unknown) => void) => {
          cb("INITIAL_SESSION", { user: { email: "aspirant@mpsc.ai" } });
          return { data: { subscription: { unsubscribe } } };
        }),
      },
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        user: { email: "aspirant@mpsc.ai" },
        profileCompletionPercent: 75,
        displayName: "Aarav Deshmukh",
        avatarKey: "saffron",
        onboardingCompleted: true,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<Navbar />);

    await screen.findByRole("button", {
      name: /Account menu \(75% profile complete\)/i,
    });

    fireEvent.click(screen.getByRole("button", { name: "Toggle Menu" }));
    const drawer = document.getElementById("mobile-navigation-drawer")!;
    expect(await within(drawer).findByText("Profile 75% complete")).toBeTruthy();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/prep/me", { cache: "no-store" });
  });

  it("renders BrandLogo in frosted Navbar and obsidian Footer", () => {
    render(
      <>
        <Navbar />
        <Footer />
      </>
    );

    const header = document.querySelector("header")!;
    expect(header.className).toContain("bg-[#FAF9F6]/85");
    expect(header.className).toContain("backdrop-blur-md");

    const footer = document.querySelector("footer")!;
    expect(footer.className).toContain("bg-[#0B0F19]");
    expect(within(footer).getByText("MPSC")).toBeTruthy();
    expect(within(footer).getByText(".ai")).toBeTruthy();
  });

  it("BrandLogo supports iconOnly compact mode", () => {
    const { container } = render(<BrandLogo variant="light" size="sm" iconOnly />);
    expect(container.querySelector("svg")).not.toBeNull();
    expect(screen.queryByText("MPSC")).toBeNull();
  });
});
