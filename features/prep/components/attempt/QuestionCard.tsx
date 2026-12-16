"use client";

import type { AttemptLanguage, AttemptMode } from "@/features/prep/repositories/attemptRepository";
import type { SerializedAttemptQuestion } from "@/features/prep/server/attemptSerializer";
import {
  preventQuestionCopy,
  QUESTION_NO_SELECT_CLASS,
  QuestionBody,
} from "@/features/prep/components/QuestionBody";
import { ExplanationCard } from "@/features/prep/components/ExplanationCard";
import { ReportIssueButton } from "@/components/feedback/ReportIssueButton";

interface QuestionCardProps {
  question: SerializedAttemptQuestion;
  language: AttemptLanguage;
  mode: AttemptMode;
  disabled: boolean;
  checkingPractice: boolean;
  bookmarkPending?: boolean;
  onSelectOption: (optionNumber: number) => void;
  onCheckPractice: () => void;
  onToggleBookmark?: () => void;
}

export function QuestionCard({
  question,
  language,
  mode,
  disabled,
  checkingPractice,
  bookmarkPending = false,
  onSelectOption,
  onCheckPractice,
  onToggleBookmark,
}: QuestionCardProps) {
  const primary = language === "mr" ? question.marathi : question.english;
  const fallback = language === "mr" ? question.english : question.marathi;
  const content = primary.question ? primary : fallback;

  const isLocked =
    disabled ||
    question.isCanceled ||
    (mode === "practice" && question.isPracticeSubmitted);

  const showPracticeFeedback =
    mode === "practice" && question.isPracticeSubmitted && !question.isCanceled;

  return (
    <article
      onCopy={preventQuestionCopy}
      onCut={preventQuestionCopy}
      className={`${QUESTION_NO_SELECT_CLASS} rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6`}
    >
      {/* Meta Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
            Q.{question.displayOrder}
          </span>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
            {question.subject}
          </span>
          {question.isMarkedForReview && (
            <span className="rounded-lg bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-800">
              Marked for Review
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-xs font-semibold">
          {mode === "practice" && onToggleBookmark && (
            <button
              type="button"
              disabled={bookmarkPending}
              aria-pressed={question.isBookmarked}
              onClick={onToggleBookmark}
              className={`rounded-md border px-2 py-0.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
                question.isBookmarked
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {question.isBookmarked ? "★ Bookmarked" : "☆ Bookmark"}
            </button>
          )}
          <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700">
            +{question.marksPositive}
          </span>
          <span className="rounded-md bg-rose-50 px-2 py-0.5 text-rose-700">
            -{question.marksNegative}
          </span>
        </div>
      </div>

      {/* Cancelled Notice */}
      {question.isCanceled && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
        >
          This question was officially cancelled by MPSC and is excluded from
          final scoring.
        </div>
      )}

      {/* Question Preamble, Stem, Match Pairs & Optional Image */}
      <QuestionBody
        content={content}
        hasImage={question.hasImage}
        imageUrl={question.imageUrl}
        imageDescription={question.imageDescription}
        questionNumber={question.displayOrder}
      />

      {/* Options */}
      <div
        role="radiogroup"
        aria-label={`Options for question ${question.displayOrder}`}
        className={`mt-5 grid gap-2.5 ${
          content.isImageOptions ? "grid-cols-2" : "grid-cols-1"
        }`}
      >
        {content.options.map((optionText, idx) => {
          const optionNum = idx + 1;
          const isSelected = question.selectedOption === optionNum;
          const isCorrectOption =
            showPracticeFeedback && question.correctOption === optionNum;
          const isWrongSelected =
            showPracticeFeedback &&
            isSelected &&
            question.correctOption !== null &&
            question.correctOption !== optionNum;

          let cardClass =
            "border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50";
          if (isCorrectOption) {
            cardClass =
              "border-emerald-500 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-500";
          } else if (isWrongSelected) {
            cardClass =
              "border-rose-500 bg-rose-50 text-rose-950 ring-1 ring-rose-500";
          } else if (isSelected) {
            cardClass =
              "border-[#FF6B00] bg-amber-50/70 text-slate-950 ring-1 ring-[#FF6B00]";
          }

          return (
            <button
              key={optionNum}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={isLocked}
              onClick={() => onSelectOption(optionNum)}
              className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition-all disabled:cursor-not-allowed ${cardClass}`}
            >
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                  isCorrectOption
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : isWrongSelected
                      ? "border-rose-600 bg-rose-600 text-white"
                      : isSelected
                        ? "border-[#FF6B00] bg-[#FF6B00] text-white"
                        : "border-slate-300 bg-slate-50 text-slate-600"
                }`}
              >
                {optionNum}
              </span>
              <span className="whitespace-pre-line leading-relaxed">
                {optionText}
              </span>
            </button>
          );
        })}
      </div>

      {/* Practice Mode Instant Check & Feedback */}
      {mode === "practice" && !question.isCanceled && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          {!question.isPracticeSubmitted ? (
            <button
              type="button"
              disabled={
                disabled ||
                checkingPractice ||
                question.selectedOption === null
              }
              onClick={onCheckPractice}
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
            >
              {checkingPractice ? "Checking..." : "Check Answer"}
            </button>
          ) : (
            <div
              role="status"
              className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
                question.selectedOption === question.correctOption
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-rose-200 bg-rose-50 text-rose-900"
              }`}
            >
              {question.selectedOption === question.correctOption
                ? `Correct! (+${question.marksPositive} mark)`
                : `Incorrect (-${question.marksNegative} mark). Official answer: Option ${question.correctOption}.`}
            </div>
          )}

          {showPracticeFeedback && (
            <ExplanationCard
              questionId={question.sourceQuestionId}
              explanationMar={question.explanationMar}
              explanationEn={question.explanationEn}
              explanationImageUrl={question.explanationImageUrl}
              explanationImageAlt={question.explanationImageAlt}
              language={language}
              defaultExpanded={
                question.selectedOption !== question.correctOption
              }
            />
          )}
        </div>
      )}

      {/* Question Card Footer (Practice Mode Only) */}
      {mode === "practice" && (
        <ReportIssueButton questionId={question.sourceQuestionId} />
      )}
    </article>
  );
}