import { describe, expect, it } from "vitest";
import { derivePaletteState, summarizePalette } from "@/features/prep/domain/attemptState";
import { parseQuestionLangJson } from "@/features/prep/domain/questionParser";
import { scoreAttemptQuestions } from "@/features/prep/domain/attemptScoring";

describe("attemptState 5-state palette", () => {
  it("derives all five CBT states accurately", () => {
    expect(derivePaletteState({ isVisited: false, selectedOption: null, isMarkedForReview: false })).toBe("not_visited");
    expect(derivePaletteState({ isVisited: true, selectedOption: null, isMarkedForReview: false })).toBe("not_answered");
    expect(derivePaletteState({ isVisited: true, selectedOption: 2, isMarkedForReview: false })).toBe("answered");
    expect(derivePaletteState({ isVisited: true, selectedOption: null, isMarkedForReview: true })).toBe("marked_for_review");
    expect(derivePaletteState({ isVisited: true, selectedOption: 3, isMarkedForReview: true })).toBe("answered_and_marked");
  });

  it("summarizes counts across questions", () => {
    const summary = summarizePalette([
      { isVisited: false, selectedOption: null, isMarkedForReview: false },
      { isVisited: true, selectedOption: 1, isMarkedForReview: false },
      { isVisited: true, selectedOption: 2, isMarkedForReview: true },
    ]);
    expect(summary).toEqual({
      not_visited: 1,
      not_answered: 0,
      answered: 1,
      marked_for_review: 0,
      answered_and_marked: 1,
    });
  });
});

describe("questionParser", () => {
  it("maps options: [null] to 4 image options", () => {
    const parsed = parseQuestionLangJson(
      JSON.stringify({ question: "See diagram", options: [null] })
    );
    expect(parsed.isImageOptions).toBe(true);
    expect(parsed.options).toHaveLength(4);
  });

  it("handles variable text option counts cleanly", () => {
    const parsed = parseQuestionLangJson(
      JSON.stringify({ question: "Pick one", options: ["A", "B", "C"] })
    );
    expect(parsed.isImageOptions).toBe(false);
    expect(parsed.options).toEqual(["A", "B", "C"]);
    expect(parsed.preamble).toBeNull();
    expect(parsed.matchPairs).toEqual([]);
  });

  it("preserves preamble and match_pairs from marvel-qa payloads", () => {
    const parsed = parseQuestionLangJson(
      JSON.stringify({
        preamble: "Study the following information carefully :\n7 students.",
        question: "Match the following :",
        match_pairs: [
          {
            left_label: "अ",
            left_text: "दीनबंधू मित्र",
            right_label: "I",
            right_text: "बार्डोली सत्याग्रह",
          },
        ],
        options: ["1", "2", "3", "4"],
      })
    );
    expect(parsed.preamble).toBe(
      "Study the following information carefully :\n7 students."
    );
    expect(parsed.matchPairs).toEqual([
      {
        leftLabel: "अ",
        leftText: "दीनबंधू मित्र",
        rightLabel: "I",
        rightText: "बार्डोली सत्याग्रह",
      },
    ]);
    expect(parsed.matchColumnHeaders).toEqual([]);
  });

  it("extracts tab-separated match_pairs column headers from question text", () => {
    const parsed = parseQuestionLangJson(
      JSON.stringify({
        question: "योग्य जोड्या लावा :\nगट 'A'\tगट 'B'",
        match_pairs: [
          {
            left_label: "a",
            left_text: "सॅलेमँडर",
            right_label: "i",
            right_text: "शीतरक्ती",
          },
        ],
        options: ["1", "2", "3", "4"],
      })
    );
    expect(parsed.question).toBe("योग्य जोड्या लावा :");
    expect(parsed.matchColumnHeaders).toEqual([
      { left: "गट 'A'", right: "गट 'B'" },
    ]);
  });

  it("extracts multi-line tab-separated column headers and ignores tabs without match_pairs", () => {
    const withPairs = parseQuestionLangJson(
      JSON.stringify({
        question:
          "योग्य जोड्या लावा :\nयादी - I \t यादी - II\n(जिल्हे) \t (लिंगगुणोत्तर प्रमाण)\nपर्यायी उत्तरे :",
        match_pairs: [
          {
            left_label: "a",
            left_text: "पुणे",
            right_label: "i",
            right_text: "915",
          },
        ],
        options: ["1", "2", "3", "4"],
      })
    );
    expect(withPairs.question).toBe("योग्य जोड्या लावा :\nपर्यायी उत्तरे :");
    expect(withPairs.matchColumnHeaders).toEqual([
      { left: "यादी - I", right: "यादी - II" },
      { left: "(जिल्हे)", right: "(लिंगगुणोत्तर प्रमाण)" },
    ]);

    const withoutPairs = parseQuestionLangJson(
      JSON.stringify({
        question: "Column A\tColumn B",
        options: ["1", "2", "3", "4"],
      })
    );
    expect(withoutPairs.question).toBe("Column A\tColumn B");
    expect(withoutPairs.matchColumnHeaders).toEqual([]);
  });
});

describe("scoreAttemptQuestions", () => {
  it("computes negative marking, excludes cancelled questions, and aggregates by subject", () => {
    const result = scoreAttemptQuestions([
      { questionId: "q1", subject: "Polity", selectedOption: 2, correctOption: 2, isCanceled: false, marksPositive: 1, marksNegative: 0.25 },
      { questionId: "q2", subject: "Polity", selectedOption: 1, correctOption: 3, isCanceled: false, marksPositive: 1, marksNegative: 0.25 },
      { questionId: "q3", subject: "History", selectedOption: null, correctOption: 4, isCanceled: false, marksPositive: 1, marksNegative: 0.25 },
      { questionId: "q4", subject: "History", selectedOption: 1, correctOption: null, isCanceled: true, marksPositive: 1, marksNegative: 0.25 },
    ]);

    expect(result.scoredQuestions).toBe(3);
    expect(result.canceledCount).toBe(1);
    expect(result.correctCount).toBe(1);
    expect(result.incorrectCount).toBe(1);
    expect(result.unattemptedCount).toBe(1);
    expect(result.netScore).toBe(0.75);
    expect(result.maxScore).toBe(3);
    expect(result.accuracyPercent).toBe(50);
  });
});