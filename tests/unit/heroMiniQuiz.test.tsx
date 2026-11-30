import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeroMiniQuiz } from "@/features/home/HeroMiniQuiz";
import { UtilitiesMarquee } from "@/features/home/UtilitiesMarquee";
import type { HeroPreviewQuestion } from "@/features/prep/repositories/heroPreviewRepository";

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

function makePreviewQuestions(count = 5): HeroPreviewQuestion[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `hq-${idx + 1}`,
    subject: ["Polity", "History", "Geography", "Economy", "Science"][idx] ?? "Polity",
    examYear: 2018,
    examTitle: "MPSC Group C Prelims 2018",
    marksPositive: 1,
    marksNegative: 0.25,
    correctOption: 1,
    explanation: idx === 0 ? "Article 324 deals with Election Commission." : null,
    marathi: {
      question: `मराठी प्रश्न ${idx + 1}`,
      options: ["पर्याय अ", "पर्याय ब", "पर्याय क", "पर्याय ड"],
      isImageOptions: false,
    },
    english: {
      question: `English Question ${idx + 1}`,
      options: ["Option A", "Option B", "Option C", "Option D"],
      isImageOptions: false,
    },
  }));
}

describe("HeroMiniQuiz & UtilitiesMarquee", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders graceful fallback card when no D1 preview questions are available", () => {
    render(<HeroMiniQuiz questions={[]} />);
    expect(screen.getByTestId("hero-mini-quiz-fallback")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Start 15-Min Free Mock/i }).getAttribute("href")
    ).toBe("/prep/sample");
  });

  it("defaults to MR, toggles MR/EN without resetting selection, shows +1.0/-0.25 feedback, and completes 5 Qs", () => {
    render(<HeroMiniQuiz questions={makePreviewQuestions(5)} />);

    // Defaults to MR
    expect(screen.getByText("मराठी प्रश्न 1")).toBeTruthy();
    expect(screen.getByText(/Question 1 of 5/i)).toBeTruthy();

    // Toggle to EN before selecting
    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    expect(screen.getByText("English Question 1")).toBeTruthy();

    // Click correct option A -> +1.0 & explanation shown
    fireEvent.click(screen.getByRole("button", { name: /Option A/i }));
    expect(screen.getByText("✓ +1.0")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain("Spot on! +1.0 mark");
    expect(screen.getByText(/Article 324 deals with Election Commission/i)).toBeTruthy();

    // Toggling back to MR preserves answered state
    fireEvent.click(screen.getByRole("button", { name: "MR" }));
    expect(screen.getByText("मराठी प्रश्न 1")).toBeTruthy();
    expect(screen.getByText("✓ +1.0")).toBeTruthy();

    // Advance to Q2 and test wrong choice (-0.25)
    fireEvent.click(screen.getByRole("button", { name: /Next Question/i }));
    expect(screen.getByText("मराठी प्रश्न 2")).toBeTruthy();
    expect(screen.getByText(/Question 2 of 5/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /पर्याय ब/i }));
    expect(screen.getByText("-0.25")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain(
      "Not quite — the answer is A (-0.25)"
    );

    // Skip through remaining questions to completion scorecard
    fireEvent.click(screen.getByRole("button", { name: /Next Question/i }));
    fireEvent.click(screen.getByRole("button", { name: /Skip/i }));
    fireEvent.click(screen.getByRole("button", { name: /Skip/i }));
    fireEvent.click(screen.getByRole("button", { name: /Skip/i }));

    expect(screen.getByTestId("hero-mini-quiz-complete")).toBeTruthy();
    expect(screen.getByText("You scored 1 / 5")).toBeTruthy();
    expect(screen.getByText("+0.75")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Try 25-Q Free Mock/i }).getAttribute("href")
    ).toBe("/prep/sample");

    // Replay resets back to Q1
    fireEvent.click(screen.getByRole("button", { name: "Replay 5 Qs" }));
    expect(screen.getByText(/Question 1 of 5/i)).toBeTruthy();
  });

  it("UtilitiesMarquee exposes all 6 utility links and browser-local privacy badge", () => {
    render(<UtilitiesMarquee />);
    const expectedHrefs = [
      "/photo-resizer",
      "/omr-generator",
      "/typing-simulator",
      "/mpsc-cut-offs",
      "/mpsc-booklist",
      "/eligibility-calculator",
    ];
    for (const href of expectedHrefs) {
      expect(document.querySelector(`a[href="${href}"]`)).not.toBeNull();
    }
    expect(
      screen.getByRole("link", { name: /100% Browser-Local • Zero File Uploads/i })
    ).toBeTruthy();
  });
});
