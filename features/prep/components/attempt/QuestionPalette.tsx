"use client";

import {
  derivePaletteState,
  summarizePalette,
  type QuestionPaletteState,
} from "@/features/prep/domain/attemptState";
import type { SerializedAttemptQuestion } from "@/features/prep/server/attemptSerializer";

interface QuestionPaletteProps {
  questions: SerializedAttemptQuestion[];
  currentIndex: number;
  onSelectIndex: (index: number) => void;
}

const STATE_STYLES: Record<QuestionPaletteState, string> = {
  not_visited: "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
  not_answered:
    "border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100",
  answered:
    "border-emerald-500 bg-emerald-600 text-white hover:bg-emerald-700",
  marked_for_review:
    "border-violet-500 bg-violet-600 text-white hover:bg-violet-700",
  answered_and_marked:
    "border-amber-500 bg-amber-500 text-white hover:bg-amber-600",
};

export function QuestionPalette({
  questions,
  currentIndex,
  onSelectIndex,
}: QuestionPaletteProps) {
  const summary = summarizePalette(
    questions.map((q) => ({
      isVisited: q.isVisited,
      selectedOption: q.selectedOption,
      isMarkedForReview: q.isMarkedForReview,
    }))
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* 5-State Legend */}
      <div className="grid shrink-0 grid-cols-2 gap-2 border-b border-slate-100 pb-3 text-[11px] font-medium text-slate-600">
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 shrink-0 rounded-sm bg-emerald-600" />
          <span>Answered ({summary.answered})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 shrink-0 rounded-sm border border-rose-300 bg-rose-50" />
          <span>Not Answered ({summary.not_answered})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 shrink-0 rounded-sm bg-violet-600" />
          <span>Marked ({summary.marked_for_review})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 shrink-0 rounded-sm bg-amber-500" />
          <span>Ans &amp; Marked ({summary.answered_and_marked})</span>
        </div>
        <div className="col-span-2 flex items-center gap-1.5">
          <span className="h-3 w-3 shrink-0 rounded-sm border border-slate-300 bg-white" />
          <span>Not Visited ({summary.not_visited})</span>
        </div>
      </div>

      {/* Question Number Grid */}
      <div
        role="navigation"
        aria-label="Question palette"
        className="mt-3 grid min-h-0 grid-cols-5 gap-1.5 overscroll-contain pr-1 sm:grid-cols-6 lg:max-h-[calc(100vh-18rem)] lg:grid-cols-5 lg:overflow-y-auto"
      >
        {questions.map((q, idx) => {
          const state = derivePaletteState({
            isVisited: q.isVisited,
            selectedOption: q.selectedOption,
            isMarkedForReview: q.isMarkedForReview,
          });
          const isCurrent = idx === currentIndex;

          return (
            <button
              key={q.attemptQuestionId}
              type="button"
              onClick={() => onSelectIndex(idx)}
              aria-label={`Question ${q.displayOrder}, ${state.replace(/_/g, " ")}`}
              aria-current={isCurrent ? "step" : undefined}
              className={`relative flex h-9 items-center justify-center rounded-lg border text-xs font-bold transition-all ${
                STATE_STYLES[state]
              } ${
                isCurrent
                  ? "ring-2 ring-slate-900 ring-offset-1"
                  : ""
              }`}
            >
              {q.displayOrder}
              {q.isCanceled && (
                <span
                  title="Cancelled question"
                  className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-slate-400"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}