import React from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExplanationCard } from "@/features/prep/components/ExplanationCard";
import { QuestionCard } from "@/features/prep/components/attempt/QuestionCard";
import { AttemptResultView } from "@/features/prep/components/attempt/AttemptResultView";
import { MistakeNotebookView } from "@/features/prep/components/MistakeNotebookView";
import { BookmarksView } from "@/features/prep/components/BookmarksView";
import { FeedbackProvider } from "@/components/feedback/FeedbackContext";
import type {
  SerializedAttemptPayload,
  SerializedAttemptQuestion,
} from "@/features/prep/server/attemptSerializer";

vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: () => null,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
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

describe("ExplanationCard", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders null when both Marathi and English explanations are empty", () => {
    const { container } = render(
      <ExplanationCard
        questionId="q1"
        explanationMar={null}
        explanationEn="   "
        language="mr"
        defaultExpanded={true}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it("parses paragraphs, bullets, numbered lists, bold segments, and Note/टीप dispute strip", () => {
    const enText = [
      "**Option 4** is correct.\n- **Point A:** First bullet.\n- **Point B:** Second bullet.",
      "1. Step one.\n2. Step two.",
      "Note: MPSC's official key differs from NCERT.",
    ].join("\n\n");

    const marText = [
      "**पर्याय 4** बरोबर आहे.\n- **मुद्दा अ:** पहिला मुद्दा.",
      "टीप: आयोगाच्या उत्तरतालिकेत तफावत आहे.",
    ].join("\n\n");

    const { rerender } = render(
      <ExplanationCard
        questionId="q82"
        explanationEn={enText}
        explanationMar={marText}
        language="en"
        defaultExpanded={true}
      />
    );

    expect(screen.getByText("Explanation")).toBeTruthy();
    const strong = screen.getByText("Option 4");
    expect(strong.tagName).toBe("STRONG");

    expect(screen.getByText("First bullet.").closest("ul")).not.toBeNull();
    expect(screen.getByText("Step one.").closest("ol")).not.toBeNull();

    const noteStrip = screen.getByTestId("explanation-dispute-note");
    expect(noteStrip.textContent).toContain("MPSC's official key differs");

    // Language switch updates immediately without unmounting
    rerender(
      <ExplanationCard
        questionId="q82"
        explanationEn={enText}
        explanationMar={marText}
        language="mr"
        defaultExpanded={true}
      />
    );
    expect(screen.getByText("स्पष्टीकरण")).toBeTruthy();
    expect(screen.getByTestId("explanation-dispute-note").textContent).toContain(
      "टीप:"
    );
  });

  it("respects defaultExpanded=false and toggles open/closed", () => {
    render(
      <ExplanationCard
        questionId="q1"
        explanationEn="Simple explanation."
        explanationMar="सोपे स्पष्टीकरण."
        language="en"
        defaultExpanded={false}
      />
    );

    const toggleBtn = screen.getByRole("button", { name: /View Explanation/i });
    expect(toggleBtn.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("Simple explanation.")).toBeNull();

    fireEvent.click(toggleBtn);
    expect(screen.getByText("Simple explanation.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Hide/i }));
    expect(screen.queryByText("Simple explanation.")).toBeNull();
  });

  it("renders diagram image and opens/closes zoom lightbox on Escape", () => {
    render(
      <ExplanationCard
        questionId="q93"
        explanationEn="1. Distance is 90.55 m."
        explanationMar="1. अंतर 90.55 मी. आहे."
        explanationImageUrl="/images/explanations/mpsc-group-c-prelims-2021/q93.png"
        explanationImageAlt="Direction triangle CBE"
        language="en"
        defaultExpanded={true}
      />
    );

    const img = screen.getByAltText("Direction triangle CBE");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(screen.getByText("Visual Diagram • mpsc.ai")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Zoom explanation diagram" }));
    const dialog = screen.getByRole("dialog", { name: "Explanation diagram zoom view" });
    expect(dialog).toBeTruthy();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Explanation diagram zoom view" })).toBeNull();
  });

  it("opens Report Explanation Error modal pre-tagged with questionId", () => {
    render(
      <FeedbackProvider>
        <ExplanationCard
          questionId="group_c-prelims-2021-q29"
          explanationEn="Historical context explanation."
          explanationMar="ऐतिहासिक संदर्भ स्पष्टीकरण."
          language="en"
          defaultExpanded={true}
        />
      </FeedbackProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Report explanation error" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Report Explanation Error")).toBeTruthy();
    expect(
      within(dialog).getByRole("radio", { name: "Question Error" }).getAttribute("aria-checked")
    ).toBe("true");
  });

  it("enforces surface collapse rules on QuestionCard, AttemptResultView, MistakeNotebookView, and BookmarksView", () => {
    const baseQuestion: SerializedAttemptQuestion = {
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
      marathi: { question: "प्र1", options: ["अ", "ब", "क", "ड"], isImageOptions: false },
      english: { question: "Q1", options: ["A", "B", "C", "D"], isImageOptions: false },
      isCanceled: false,
      correctOption: 1,
      selectedOption: 1,
      isVisited: true,
      isMarkedForReview: false,
      isPracticeSubmitted: true,
      isBookmarked: false,
      clientRevision: 1,
      explanationEn: "Correct answer explanation.",
      explanationMar: "अचूक उत्तराचे स्पष्टीकरण.",
    };

    // 1. Exam mode never renders ExplanationCard
    const { rerender } = render(
      <QuestionCard
        question={baseQuestion}
        language="en"
        mode="exam"
        disabled={false}
        checkingPractice={false}
        onSelectOption={() => {}}
        onCheckPractice={() => {}}
      />
    );
    expect(screen.queryByTestId("explanation-card")).toBeNull();

    // 2. Practice mode: Correct answer -> collapsed by default
    rerender(
      <QuestionCard
        question={baseQuestion}
        language="en"
        mode="practice"
        disabled={false}
        checkingPractice={false}
        onSelectOption={() => {}}
        onCheckPractice={() => {}}
      />
    );
    expect(screen.getByTestId("explanation-card")).toBeTruthy();
    expect(screen.queryByText("Correct answer explanation.")).toBeNull();

    // 3. Practice mode: Wrong answer -> expanded by default
    rerender(
      <QuestionCard
        question={{
          ...baseQuestion,
          attemptQuestionId: "aq-2",
          sourceQuestionId: "q-2",
          selectedOption: 2,
          explanationEn: "Wrong answer explanation.",
        }}
        language="en"
        mode="practice"
        disabled={false}
        checkingPractice={false}
        onSelectOption={() => {}}
        onCheckPractice={() => {}}
      />
    );
    expect(screen.getByText("Wrong answer explanation.")).toBeTruthy();
    cleanup();

    // 4. AttemptResultView: wrong & unanswered expanded, correct collapsed
    const resultPayload: SerializedAttemptPayload = {
      attempt: {
        id: "att-1",
        attemptKind: "official_paper",
        mode: "exam",
        sourceExamId: "exam-1",
        status: "submitted",
        language: "en",
        durationSeconds: 3600,
        remainingSeconds: 0,
        startedAt: "2026-12-01 00:00:00",
        deadlineAt: null,
        pausedAt: null,
        submittedAt: "2026-12-01 01:00:00",
        activeTimeSeconds: 1800,
        totalQuestions: 3,
        scoredQuestions: 3,
        canceledQuestions: 0,
        answeredCount: 2,
        correctCount: 1,
        incorrectCount: 1,
        unansweredCount: 1,
        marksObtained: 0.75,
        marksMaximum: 3,
        accuracyPercent: 50,
        subjectSummary: [],
        configSnapshot: { exam_title: "2021 Prelims" },
        version: 2,
      },
      questions: [
        { ...baseQuestion, attemptQuestionId: "r-1", sourceQuestionId: "q-r1", selectedOption: 1, explanationEn: "Review correct hidden." },
        { ...baseQuestion, attemptQuestionId: "r-2", sourceQuestionId: "q-r2", displayOrder: 2, selectedOption: 2, explanationEn: "Review wrong visible." },
        { ...baseQuestion, attemptQuestionId: "r-3", sourceQuestionId: "q-r3", displayOrder: 3, selectedOption: null, explanationEn: "Review skipped visible." },
      ],
    };
    render(<AttemptResultView payload={resultPayload} />);
    expect(screen.queryByText("Review correct hidden.")).toBeNull();
    expect(screen.getByText("Review wrong visible.")).toBeTruthy();
    expect(screen.getByText("Review skipped visible.")).toBeTruthy();
    cleanup();

    // 5. MistakeNotebookView & BookmarksView start collapsed
    render(
      <MistakeNotebookView
        initialItems={[
          {
            mistakeItemId: "m-1",
            questionId: "q-m1",
            status: "needs_practice",
            wrongCount: 1,
            lastWrongAt: null,
            lastCorrectAt: null,
            lastAttemptId: null,
            updatedAt: "2026-12-01",
            lastWrongSelectedOption: 2,
            missType: "wrong",
            examId: "exam-1",
            examTitle: "2021 Prelims",
            examCode: "group_c",
            stage: "prelims",
            examYear: 2021,
            examSlug: "2021",
            qNo: 1,
            subject: "Polity",
            topic: null,
            marksPositive: 1,
            marksNegative: 0.25,
            hasImage: false,
            imageUrl: null,
            imageDescription: null,
            marathi: baseQuestion.marathi,
            english: baseQuestion.english,
            correctOption: 1,
            isCanceled: false,
            explanationEn: "Mistake hidden initially.",
            explanationMar: "चुकीचे प्रश्न लपवलेले.",
          },
        ]}
        initialSummary={{
          totalCount: 1,
          needsPracticeCount: 1,
          improvedCount: 0,
          wrongCount: 1,
          unattemptedCount: 0,
          incorrectNeedsPracticeCount: 1,
          incorrectImprovedCount: 0,
          unattemptedNeedsPracticeCount: 0,
          unattemptedImprovedCount: 0,
          subjects: ["Polity"],
        }}
      />
    );
    expect(screen.getByTestId("explanation-card")).toBeTruthy();
    expect(screen.queryByText("चुकीचे प्रश्न लपवलेले.")).toBeNull();
    cleanup();

    render(
      <BookmarksView
        initialItems={[
          {
            bookmarkId: "b-1",
            questionId: "q-b1",
            bookmarkedAt: "2026-12-01",
            examId: "exam-1",
            examTitle: "2021 Prelims",
            examCode: "group_c",
            stage: "prelims",
            examYear: 2021,
            examSlug: "2021",
            qNo: 1,
            subject: "Polity",
            topic: null,
            marksPositive: 1,
            marksNegative: 0.25,
            hasImage: false,
            imageUrl: null,
            imageDescription: null,
            marathi: baseQuestion.marathi,
            english: baseQuestion.english,
            correctOption: 1,
            isCanceled: false,
            explanationEn: "Bookmark hidden initially.",
            explanationMar: "बुकमार्क लपवलेले.",
          },
        ]}
        initialSubjects={["Polity"]}
      />
    );
    expect(screen.getByTestId("explanation-card")).toBeTruthy();
    expect(screen.queryByText("बुकमार्क लपवलेले.")).toBeNull();
  });
});
