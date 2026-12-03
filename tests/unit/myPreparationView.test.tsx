import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MyPreparationView } from "@/features/prep/components/MyPreparationView";
import type {
  MyPreparationSummary,
  PreparationAttemptItem,
} from "@/features/prep/repositories/myPreparationRepository";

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

function makeAttempt(index: number): PreparationAttemptItem {
  return {
    id: `att-${index}`,
    title: `Mock Paper ${index}`,
    attemptKind: "official_paper",
    mode: "exam",
    status: "submitted",
    sourceExamId: "exam-1",
    examYear: 2024,
    examSlug: "paper-1",
    totalQuestions: 100,
    answeredCount: 80,
    correctCount: 60,
    marksObtained: 55,
    marksMaximum: 100,
    accuracyPercent: 75,
    startedAt: "2026-12-01T10:00:00Z",
    submittedAt: "2026-12-01T11:00:00Z",
    updatedAt: "2026-12-01T11:00:00Z",
  };
}

function makeSummary(recentCount: number): MyPreparationSummary {
  return {
    overview: {
      submittedOfficialCount: recentCount,
      submittedCustomCount: 0,
      totalSubmittedAttempts: recentCount,
      totalSolved: 80 * recentCount,
      totalCorrect: 60 * recentCount,
      overallAccuracyPercent: 75,
      totalActiveTimeSeconds: 3600,
      bookmarkCount: 0,
      mistakesNeedsPracticeCount: 0,
      mistakesImprovedCount: 0,
    },
    subjects: [],
    officialPapersProgress: [],
    activeAttempts: [],
    recentAttempts: Array.from({ length: recentCount }, (_, i) =>
      makeAttempt(i + 1)
    ),
  };
}

describe("MyPreparationView recent completed attempts collapse/expand", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows only the last 4 attempts initially and expands/collapses all on click", () => {
    render(<MyPreparationView initialSummary={makeSummary(7)} />);

    expect(screen.getByText("Mock Paper 1")).toBeTruthy();
    expect(screen.getByText("Mock Paper 4")).toBeTruthy();
    expect(screen.queryByText("Mock Paper 5")).toBeNull();
    expect(screen.queryByText("Mock Paper 7")).toBeNull();

    const toggleBtn = screen.getByRole("button", { name: /View all \(7\)/i });
    expect(toggleBtn.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(toggleBtn);
    expect(screen.getByText("Mock Paper 5")).toBeTruthy();
    expect(screen.getByText("Mock Paper 7")).toBeTruthy();
    const collapseBtn = screen.getByRole("button", { name: /Show fewer/i });
    expect(collapseBtn.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(collapseBtn);
    expect(screen.queryByText("Mock Paper 5")).toBeNull();
  });

  it("hides expand/collapse button when 4 or fewer recent attempts exist", () => {
    render(<MyPreparationView initialSummary={makeSummary(4)} />);
    expect(screen.getByText("Mock Paper 4")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /View all/i })).toBeNull();
  });
});
