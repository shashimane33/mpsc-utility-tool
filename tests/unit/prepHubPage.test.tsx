import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PrepHubPage from "@/app/prep/page";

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

vi.mock("@/features/prep/lib/getPrepDb", () => ({
  getPrepDb: vi.fn().mockResolvedValue(null),
}));

describe("PrepHubPage", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("renders the 3 primary hero CTAs and secondary quick links cleanly", async () => {
    const ui = await PrepHubPage();
    render(ui);

    const papersLink = screen.getByRole("link", {
      name: /Browse Previous Year Papers/i,
    });
    expect(papersLink.getAttribute("href")).toBe("/prep/previous-papers");

    const sampleLink = screen.getByRole("link", {
      name: /Start 15-Min Free Mock/i,
    });
    expect(sampleLink.getAttribute("href")).toBe("/prep/sample");

    const customLinks = screen.getAllByRole("link", {
      name: /Custom PYQ Practice/i,
    });
    expect(customLinks[0]?.getAttribute("href")).toBe("/prep/custom-practice");

    expect(
      screen.getAllByRole("link", { name: "My Preparation" }).length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByRole("link", { name: "Mistake Notebook" }).length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByRole("link", { name: "Saved Bookmarks" }).length
    ).toBeGreaterThanOrEqual(1);
  });
});
