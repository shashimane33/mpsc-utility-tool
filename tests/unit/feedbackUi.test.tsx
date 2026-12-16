import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { FeedbackProvider } from "@/components/feedback/FeedbackContext";
import { QuestionCard } from "@/features/prep/components/attempt/QuestionCard";
import { AttemptResultView } from "@/features/prep/components/attempt/AttemptResultView";
import type {
  SerializedAttemptPayload,
  SerializedAttemptQuestion,
} from "@/features/prep/server/attemptSerializer";

vi.mock("next/navigation", () => ({
  usePathname: () => "/prep/previous-papers",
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
  createSupabaseBrowserClient: () => null,
}));

function makeQuestion(
  overrides: Partial<SerializedAttemptQuestion> = {}
): SerializedAttemptQuestion {
  return {
    attemptQuestionId: "aq-1",
    sourceQuestionId: "q-groupc-2024-12",
    originalQNo: 12,
    displayOrder: 12,
    subject: "Polity",
    topic: null,
    marksPositive: 1,
    marksNegative: 0.25,
    isCanceled: false,
    hasImage: false,
    imageUrl: null,
    imageDescription: null,
    selectedOption: null,
    isVisited: true,
    isMarkedForReview: false,
    isPracticeSubmitted: false,
    isBookmarked: false,
    clientRevision: 1,
    correctOption: 2,
    english: {
      preamble: null,
      question: "Which article deals with Money Bills?",
      matchPairs: undefined,
      options: ["Article 108", "Article 110", "Article 112", "Article 123"],
      isImageOptions: false,
    },
    marathi: {
      preamble: null,
      question: "धन विधेयकाशी संबंधित कलम कोणते?",
      matchPairs: undefined,
      options: ["कलम १०८", "कलम ११०", "कलम ११२", "कलम १२३"],
      isImageOptions: false,
    },
    ...overrides,
  };
}

describe("Feedback UI placements & modal submission flow", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("opens Feedback modal from Footer with General defaulted and shows 3s toast on submit", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <FeedbackProvider>
        <Footer />
      </FeedbackProvider>
    );

    const feedbackBtn = screen.getByRole("button", { name: "Feedback" });
    fireEvent.click(feedbackBtn);

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("radio", { name: "General" }).getAttribute("aria-checked")
    ).toBe("true");

    const textarea = within(dialog).getByPlaceholderText(
      "What's broken or what would help your prep?"
    );
    fireEvent.change(textarea, {
      target: { value: "Dark mode for night study would be awesome." },
    });

    fireEvent.click(within(dialog).getByRole("button", { name: "Submit" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/feedback",
      expect.objectContaining({
        method: "POST",
      })
    );
    const body = JSON.parse(
      (fetchMock.mock.calls[0]?.[1] as { body: string }).body
    ) as Record<string, unknown>;
    expect(body.category).toBe("general");
    expect(body.question_id).toBeNull();

    expect(screen.getByText("Thanks..! Your feedback logged.")).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(3100);
    });
    expect(screen.queryByText("Thanks..! Your feedback logged.")).toBeNull();
  });

  it("renders Feedback link in mobile drawer and closes drawer when clicked", () => {
    render(
      <FeedbackProvider>
        <Navbar />
      </FeedbackProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Toggle Menu" }));
    const drawer = document.getElementById("mobile-navigation-drawer")!;
    expect(drawer).toBeTruthy();

    const drawerFeedbackBtn = within(drawer).getByRole("button", {
      name: "Feedback",
    });
    fireEvent.click(drawerFeedbackBtn);

    expect(document.getElementById("mobile-navigation-drawer")).toBeNull();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("hides Report issue during active timed Exam Mode and shows it in Practice Mode", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const q = makeQuestion();
    const { rerender } = render(
      <FeedbackProvider>
        <QuestionCard
          question={q}
          language="en"
          mode="exam"
          disabled={false}
          checkingPractice={false}
          onSelectOption={() => {}}
          onCheckPractice={() => {}}
        />
      </FeedbackProvider>
    );

    expect(screen.queryByRole("button", { name: "Report issue" })).toBeNull();

    rerender(
      <FeedbackProvider>
        <QuestionCard
          question={q}
          language="en"
          mode="practice"
          disabled={false}
          checkingPractice={false}
          onSelectOption={() => {}}
          onCheckPractice={() => {}}
        />
      </FeedbackProvider>
    );

    const reportBtn = screen.getByRole("button", { name: "Report issue" });
    fireEvent.click(reportBtn);

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog)
        .getByRole("radio", { name: "Question Error" })
        .getAttribute("aria-checked")
    ).toBe("true");

    fireEvent.change(
      within(dialog).getByPlaceholderText(
        "What's broken or what would help your prep?"
      ),
      { target: { value: "Option 2 has a typo in English." } }
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "Submit" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    const body = JSON.parse(
      (fetchMock.mock.calls[0]?.[1] as { body: string }).body
    ) as Record<string, unknown>;
    expect(body.category).toBe("question_error");
    expect(body.question_id).toBe("q-groupc-2024-12");
  });

  it("shows Report issue on question cards in Exam Review Mode (AttemptResultView)", () => {
    const q = makeQuestion({ selectedOption: 2 });
    const payload: SerializedAttemptPayload = {
      attempt: {
        id: "att-1",
        attemptKind: "official_paper",
        mode: "exam",
        sourceExamId: "exam-1",
        status: "submitted",
        language: "en",
        configSnapshot: { exam_title: "Group C 2024" },
        totalQuestions: 1,
        scoredQuestions: 1,
        canceledQuestions: 0,
        answeredCount: 1,
        correctCount: 1,
        incorrectCount: 0,
        unansweredCount: 0,
        marksObtained: 1,
        marksMaximum: 1,
        accuracyPercent: 100,
        activeTimeSeconds: 30,
        durationSeconds: 3600,
        remainingSeconds: 3570,
        deadlineAt: null,
        pausedAt: null,
        startedAt: "2026-01-01T00:00:00Z",
        submittedAt: "2026-01-01T00:00:30Z",
        subjectSummary: [],
        version: 1,
      },
      questions: [q],
    };

    render(
      <FeedbackProvider>
        <AttemptResultView payload={payload} />
      </FeedbackProvider>
    );

    const reportBtn = screen.getByRole("button", { name: "Report issue" });
    fireEvent.click(reportBtn);

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog)
        .getByRole("radio", { name: "Question Error" })
        .getAttribute("aria-checked")
    ).toBe("true");
  });
});
