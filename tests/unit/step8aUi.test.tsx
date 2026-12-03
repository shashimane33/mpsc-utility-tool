import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AppChrome from "@/components/AppChrome";
import { PrepPageSkeleton } from "@/features/prep/components/PrepPageSkeleton";
import { AttemptRunner } from "@/features/prep/components/attempt/AttemptRunner";
import { AttemptResultView } from "@/features/prep/components/attempt/AttemptResultView";
import type { SerializedAttemptPayload } from "@/features/prep/server/attemptSerializer";

const mockUsePathname = vi.fn<() => string>();
const mockRouterPush = vi.fn();
const mockRouterReplace = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
  useRouter: () => ({
    push: mockRouterPush,
    replace: mockRouterReplace,
  }),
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

vi.mock("@/components/Navbar", () => ({
  default: () => <header data-testid="mock-navbar">Navbar</header>,
}));

vi.mock("@/components/Footer", () => ({
  default: () => <footer data-testid="mock-footer">Footer</footer>,
}));

function makeAttemptPayload(
  status: "in_progress" | "paused" | "submitted" = "in_progress"
): SerializedAttemptPayload {
  return {
    attempt: {
      id: "att-1",
      attemptKind: "official_paper",
      mode: "exam",
      sourceExamId: "exam-1",
      status,
      language: "mr",
      durationSeconds: 3600,
      remainingSeconds: 1800,
      startedAt: "2026-01-01T00:00:00Z",
      deadlineAt: "2026-01-01T01:00:00Z",
      pausedAt: null,
      submittedAt: status === "submitted" ? "2026-01-01T00:30:00Z" : null,
      activeTimeSeconds: 120,
      totalQuestions: 1,
      scoredQuestions: 1,
      canceledQuestions: 0,
      answeredCount: 1,
      correctCount: 1,
      incorrectCount: 0,
      unansweredCount: 0,
      marksObtained: status === "submitted" ? 1 : null,
      marksMaximum: status === "submitted" ? 1 : null,
      accuracyPercent: status === "submitted" ? 100 : null,
      subjectSummary: [],
      configSnapshot: { exam_title: "Group C Prelims 2023" },
      version: 1,
    },
    questions: [
      {
        attemptQuestionId: "aq-1",
        sourceQuestionId: "q-1",
        originalQNo: 1,
        displayOrder: 1,
        subject: "Polity",
        topic: null,
        marksPositive: 1,
        marksNegative: 0.25,
        hasImage: false,
        imageUrl: null,
        imageDescription: null,
        marathi: {
          question: "प्रश्न १",
          options: ["अ", "ब", "क", "ड"],
          isImageOptions: false,
        },
        english: {
          question: "Question 1",
          options: ["A", "B", "C", "D"],
          isImageOptions: false,
        },
        isCanceled: false,
        correctOption: status === "submitted" ? 1 : null,
        selectedOption: status === "submitted" ? 1 : null,
        isVisited: true,
        isMarkedForReview: false,
        isPracticeSubmitted: false,
        isBookmarked: false,
        clientRevision: 0,
      },
    ],
  };
}

describe("Step 8A UI & Guard Checks", () => {
  beforeEach(() => {
    mockUsePathname.mockReturnValue("/prep");
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("AppChrome renders Navbar & Footer on /prep and hides them on /prep/attempts/*", () => {
    mockUsePathname.mockReturnValue("/prep");
    const { rerender } = render(
      <AppChrome>
        <div>Prep Content</div>
      </AppChrome>
    );
    expect(screen.getByTestId("mock-navbar")).toBeTruthy();
    expect(screen.getByTestId("mock-footer")).toBeTruthy();

    mockUsePathname.mockReturnValue("/prep/attempts/att-1");
    rerender(
      <AppChrome>
        <div>Attempt Content</div>
      </AppChrome>
    );
    expect(screen.queryByTestId("mock-navbar")).toBeNull();
    expect(screen.queryByTestId("mock-footer")).toBeNull();
    expect(screen.getByText("Attempt Content")).toBeTruthy();
  });

  it("PrepPageSkeleton renders accessible loading skeleton", () => {
    render(<PrepPageSkeleton />);
    const main = screen.getByLabelText("Loading MPSC Prep page");
    expect(main.getAttribute("aria-busy")).toBe("true");
  });

  it("AttemptResultView renders Back to MPSC Prep and My Preparation links", () => {
    render(<AttemptResultView payload={makeAttemptPayload("submitted")} />);
    expect(
      screen.getByRole("link", { name: /Back to MPSC Prep/i }).getAttribute("href")
    ).toBe("/prep");
    expect(
      screen.getByRole("link", { name: /My Preparation/i }).getAttribute("href")
    ).toBe("/prep/my-preparation");
  });

  it("AttemptRunner opens Leave Live Exam? modal on Exit Test/popstate, guards beforeunload, and pauses on Pause & Save Progress", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: "paused", remainingSeconds: 1800 }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<AttemptRunner initialPayload={makeAttemptPayload("in_progress")} />);

    // 1. Continue Test closes modal
    fireEvent.click(screen.getByRole("button", { name: "Exit Test" }));
    expect(screen.getByRole("heading", { name: "Leave Live Exam?" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Continue Test" }));
    expect(screen.queryByRole("heading", { name: "Leave Live Exam?" })).toBeNull();

    // 2. popstate (Back button) re-opens modal
    fireEvent(window, new PopStateEvent("popstate"));
    expect(screen.getByRole("heading", { name: "Leave Live Exam?" })).toBeTruthy();

    // 3. beforeunload calls preventDefault while in_progress
    const unloadEvent = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unloadEvent);
    expect(unloadEvent.defaultPrevented).toBe(true);

    // 4. Pause & Save Progress calls /pause and navigates to /prep/my-preparation
    fireEvent.click(
      screen.getByRole("button", { name: "Pause & Save Progress" })
    );
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/prep/attempts/att-1/pause",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ action: "pause" }),
        })
      );
      expect(mockRouterPush).toHaveBeenCalledWith("/prep/my-preparation");
    });
  });

  it("AttemptRunner calls /discard and navigates to /prep on Discard Attempt", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ attemptId: "att-1", discarded: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<AttemptRunner initialPayload={makeAttemptPayload("in_progress")} />);

    fireEvent.click(screen.getByRole("button", { name: "Exit Test" }));
    fireEvent.click(screen.getByRole("button", { name: "Discard Attempt" }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/prep/attempts/att-1/discard",
        expect.objectContaining({ method: "POST" })
      );
      expect(mockRouterPush).toHaveBeenCalledWith("/prep");
    });
  });
});
