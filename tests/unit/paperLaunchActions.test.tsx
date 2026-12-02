import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PaperLaunchActions } from "@/features/prep/components/PaperLaunchActions";

const mockPush = vi.fn<(href: string) => void>();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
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

describe("PaperLaunchActions", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  const examId = "mpsc-group-c-prelims-2023";
  const canonicalPath = "/prep/group-c/prelims/2023/group-c-prelims-2023";

  it("renders maintenance banner when feature flag is disabled", () => {
    render(
      <PaperLaunchActions
        examId={examId}
        canonicalPath={canonicalPath}
        isAuthenticated={true}
        isFeatureEnabled={false}
        activeExamAttemptId={null}
        activePracticeAttemptId={null}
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
        examId={examId}
        canonicalPath={canonicalPath}
        isAuthenticated={false}
        isFeatureEnabled={true}
        activeExamAttemptId={null}
        activePracticeAttemptId={null}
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

  it("launches a new exam attempt via POST /api/prep/attempts and navigates", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ attemptId: "att-new-123", resumed: false }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <PaperLaunchActions
        examId={examId}
        canonicalPath={canonicalPath}
        isAuthenticated={true}
        isFeatureEnabled={true}
        activeExamAttemptId={null}
        activePracticeAttemptId={null}
      />
    );

    const examBtn = screen.getByRole("button", { name: "Start Exam Mode →" });
    fireEvent.click(examBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/prep/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examId,
          mode: "exam",
          discardExisting: false,
        }),
      });
      expect(mockPush).toHaveBeenCalledWith("/prep/attempts/att-new-123");
    });
  });

  it("prevents duplicate POST requests on rapid double-tap via synchronous ref lock", async () => {
    let resolveFetch!: (val: unknown) => void;
    const fetchMock = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <PaperLaunchActions
        examId={examId}
        canonicalPath={canonicalPath}
        isAuthenticated={true}
        isFeatureEnabled={true}
        activeExamAttemptId={null}
        activePracticeAttemptId={null}
      />
    );

    const examBtn = screen.getByRole("button", { name: "Start Exam Mode →" });
    fireEvent.click(examBtn);
    fireEvent.click(examBtn);

    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveFetch({
      ok: true,
      json: async () => ({ attemptId: "att-lock-1", resumed: false }),
    });

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/prep/attempts/att-lock-1");
    });
  });

  it("renders Resume links and Start Over confirmation modal for active attempts", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ attemptId: "att-fresh-456", resumed: false }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <PaperLaunchActions
        examId={examId}
        canonicalPath={canonicalPath}
        isAuthenticated={true}
        isFeatureEnabled={true}
        activeExamAttemptId="att-exam-1"
        activePracticeAttemptId="att-practice-2"
      />
    );

    const resumeExam = screen.getByRole("link", { name: "Resume Exam →" });
    const resumePractice = screen.getByRole("link", {
      name: "Resume Practice →",
    });
    expect(resumeExam.getAttribute("href")).toBe("/prep/attempts/att-exam-1");
    expect(resumePractice.getAttribute("href")).toBe(
      "/prep/attempts/att-practice-2"
    );

    const startOverButtons = screen.getAllByRole("button", {
      name: "Start Over",
    });
    fireEvent.click(startOverButtons[0]);

    expect(
      screen.getByRole("dialog", {
        name: "Discard unfinished Exam attempt?",
      })
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Discard & Start Fresh" })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/prep/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examId,
          mode: "exam",
          discardExisting: true,
        }),
      });
      expect(mockPush).toHaveBeenCalledWith("/prep/attempts/att-fresh-456");
    });
  });

  it("displays an error alert when launching an attempt fails", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: { message: "Published exam not found." } }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <PaperLaunchActions
        examId={examId}
        canonicalPath={canonicalPath}
        isAuthenticated={true}
        isFeatureEnabled={true}
        activeExamAttemptId={null}
        activePracticeAttemptId={null}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Start Practice Mode" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Published exam not found.");
    expect(mockPush).not.toHaveBeenCalled();
  });
});
