import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PaperLaunchActions } from "@/features/prep/components/PaperLaunchActions";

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

describe("PaperLaunchActions", () => {
  afterEach(() => {
    cleanup();
  });

  const canonicalPath = "/prep/group-c/prelims/2023/group-c-prelims-2023";

  it("renders maintenance banner when feature flag is disabled", () => {
    render(
      <PaperLaunchActions
        canonicalPath={canonicalPath}
        isAuthenticated={true}
        isFeatureEnabled={false}
      />
    );

    expect(
      screen.getByText(
        "Previous Year Paper attempts are temporarily paused for maintenance."
      )
    ).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders sign-in links preserving ?next= when signed out", () => {
    render(
      <PaperLaunchActions
        canonicalPath={canonicalPath}
        isAuthenticated={false}
        isFeatureEnabled={true}
      />
    );

    const expectedHref = `/auth/login?next=${encodeURIComponent(canonicalPath)}`;
    const examLink = screen.getByRole("link", {
      name: /Sign in to Start Exam Mode/,
    });
    const practiceLink = screen.getByRole("link", {
      name: "Sign in for Practice Mode",
    });

    expect(examLink.getAttribute("href")).toBe(expectedHref);
    expect(practiceLink.getAttribute("href")).toBe(expectedHref);
  });

  it("renders Phase 5 disabled launch buttons when signed in and feature enabled", () => {
    render(
      <PaperLaunchActions
        canonicalPath={canonicalPath}
        isAuthenticated={true}
        isFeatureEnabled={true}
      />
    );

    const examBtn = screen.getByRole("button", {
      name: "Start Exam Mode (Engine in Phase 5)",
    });
    const practiceBtn = screen.getByRole("button", {
      name: "Start Practice Mode (Engine in Phase 5)",
    });

    expect(examBtn.hasAttribute("disabled")).toBe(true);
    expect(practiceBtn.hasAttribute("disabled")).toBe(true);
    expect(
      screen.getByText(/Signed in — your account is ready to launch attempts/)
    ).toBeTruthy();
  });
});
