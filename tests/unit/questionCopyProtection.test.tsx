import { describe, expect, it } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { QuestionCard } from "@/features/prep/components/attempt/QuestionCard";

describe("QuestionCard copy protection", () => {
  it("renders with select-none and prevents copy/cut events", () => {
    const { container } = render(
      <QuestionCard
        question={{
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
            preamble: null,
            question: "प्रश्न १",
            matchPairs: [],
            matchColumnHeaders: [],
            options: ["अ", "ब", "क", "ड"],
            isImageOptions: false,
          },
          english: {
            preamble: null,
            question: "Question 1",
            matchPairs: [],
            matchColumnHeaders: [],
            options: ["A", "B", "C", "D"],
            isImageOptions: false,
          },
          isCanceled: false,
          correctOption: null,
          selectedOption: null,
          isVisited: true,
          isMarkedForReview: false,
          isPracticeSubmitted: false,
          isBookmarked: false,
          clientRevision: 0,
        }}
        language="mr"
        mode="exam"
        disabled={false}
        checkingPractice={false}
        onSelectOption={() => {}}
        onCheckPractice={() => {}}
      />
    );

    const article = container.querySelector("article")!;
    expect(article.className).toContain("select-none");

    const copyAllowed = fireEvent.copy(article);
    expect(copyAllowed).toBe(false);

    const cutAllowed = fireEvent.cut(article);
    expect(cutAllowed).toBe(false);
  });
});
