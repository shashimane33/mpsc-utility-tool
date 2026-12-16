"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { AttemptLanguage } from "@/features/prep/repositories/attemptRepository";
import type { SubjectScoreSummary } from "@/features/prep/domain/attemptScoring";
import type {
  SerializedAttemptPayload,
  SerializedAttemptQuestion,
} from "@/features/prep/server/attemptSerializer";
import {
  preventQuestionCopy,
  QUESTION_NO_SELECT_CLASS,
  QuestionBody,
} from "@/features/prep/components/QuestionBody";
import { ExplanationCard } from "@/features/prep/components/ExplanationCard";
import { ReportIssueButton } from "@/components/feedback/ReportIssueButton";

interface AttemptResultViewProps {
  payload: SerializedAttemptPayload;
}

type ReviewFilter = "all" | "incorrect" | "unanswered" | "correct" | "canceled";

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

function classifyQuestion(
  q: SerializedAttemptQuestion
): Exclude<ReviewFilter, "all"> {
  if (q.isCanceled) return "canceled";
  if (q.selectedOption === null) return "unanswered";
  if (q.correctOption !== null && q.selectedOption === q.correctOption) {
    return "correct";
  }
  return "incorrect";
}

export function AttemptResultView({ payload }: AttemptResultViewProps) {
  const { attempt, questions } = payload;
  const [language, setLanguage] = useState<AttemptLanguage>(attempt.language);
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [bookmarkedByQuestionId, setBookmarkedByQuestionId] = useState<
    Record<string, boolean>
  >(() =>
    Object.fromEntries(
      questions.map((q) => [q.sourceQuestionId, q.isBookmarked])
    )
  );
  const [pendingBookmarkId, setPendingBookmarkId] = useState<string | null>(
    null
  );
  const [bookmarkError, setBookmarkError] = useState<string | null>(null);

  async function toggleBookmark(sourceQuestionId: string) {
    const nextState = !bookmarkedByQuestionId[sourceQuestionId];
    setPendingBookmarkId(sourceQuestionId);
    setBookmarkError(null);
    setBookmarkedByQuestionId((prev) => ({
      ...prev,
      [sourceQuestionId]: nextState,
    }));

    try {
      const res = await fetch("/api/prep/bookmarks", {
        method: nextState ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: sourceQuestionId }),
      });
      if (!res.ok) {
        throw new Error("BOOKMARK_FAILED");
      }
    } catch {
      setBookmarkedByQuestionId((prev) => ({
        ...prev,
        [sourceQuestionId]: !nextState,
      }));
      setBookmarkError("Could not update bookmark. Please retry.");
    } finally {
      setPendingBookmarkId(null);
    }
  }

  const examTitle =
    typeof attempt.configSnapshot?.exam_title === "string"
      ? attempt.configSnapshot.exam_title
      : "MPSC Previous Year Paper";

  const subjectRows = Array.isArray(attempt.subjectSummary)
    ? (attempt.subjectSummary as SubjectScoreSummary[])
    : [];

  const filteredQuestions = useMemo(() => {
    if (filter === "all") return questions;
    return questions.filter((q) => classifyQuestion(q) === filter);
  }, [questions, filter]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Top Exit Bar (since global chrome is hidden on /prep/attempts/*) */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/prep"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50"
        >
          ← Back to MPSC Prep
        </Link>
        <Link
          href="/prep/my-preparation"
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-slate-800"
        >
          My Preparation
        </Link>
      </div>

      {/* Header Band */}
      <div className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-emerald-800">
              {attempt.status === "auto_submitted"
                ? "Auto-Submitted (Time Up)"
                : "Submitted"}
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              {attempt.mode === "exam" ? "Exam Mode" : "Practice Mode"}
            </span>
          </div>
          <h1 className="mt-2.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {examTitle}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Active time: {formatDuration(attempt.activeTimeSeconds)} • Scored{" "}
            {attempt.scoredQuestions} of {attempt.totalQuestions} questions
            {attempt.canceledQuestions > 0
              ? ` (${attempt.canceledQuestions} cancelled excluded)`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {attempt.attemptKind === "custom_practice" && (
            <Link
              href="/prep/custom-practice"
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              New Custom Practice
            </Link>
          )}
          <Link
            href="/prep/mistakes"
            className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-slate-800"
          >
            Mistake Notebook
          </Link>
          <Link
            href="/prep/bookmarks"
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
          >
            Bookmarks
          </Link>
          <Link
            href="/prep/previous-papers"
            className="inline-flex items-center justify-center rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000]"
          >
            All Previous Papers
          </Link>
        </div>
      </div>

      {/* Aggregate KPI Cards */}
      <section
        aria-label="Attempt score summary"
        className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4">
          <p className="text-xs font-semibold text-amber-900">Net Score</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {attempt.marksObtained ?? 0}
            <span className="text-sm font-semibold text-slate-500">
              {" "}
              / {attempt.marksMaximum ?? 0}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Accuracy</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {attempt.accuracyPercent ?? 0}%
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4">
          <p className="text-xs font-semibold text-emerald-800">Correct</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-900">
            {attempt.correctCount}
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200/80 bg-rose-50/40 p-4">
          <p className="text-xs font-semibold text-rose-800">
            Incorrect / Unanswered
          </p>
          <p className="mt-1 text-2xl font-extrabold text-rose-900">
            {attempt.incorrectCount}
            <span className="text-sm font-semibold text-slate-500">
              {" "}
              / {attempt.unansweredCount}
            </span>
          </p>
        </div>
      </section>

      {/* Subject-Wise Breakdown */}
      {subjectRows.length > 0 && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 sm:text-base">
            Subject-Wise Performance
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Subject</th>
                  <th className="px-2 py-2 font-semibold">Correct</th>
                  <th className="px-2 py-2 font-semibold">Incorrect</th>
                  <th className="px-2 py-2 font-semibold">Unattempted</th>
                  <th className="px-2 py-2 font-semibold">Accuracy</th>
                  <th className="py-2 pl-2 text-right font-semibold">
                    Net Score
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {subjectRows.map((row) => (
                  <tr key={row.subject}>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">
                      {row.subject}
                    </td>
                    <td className="px-2 py-2.5 text-emerald-700">
                      {row.correct}
                    </td>
                    <td className="px-2 py-2.5 text-rose-700">
                      {row.incorrect}
                    </td>
                    <td className="px-2 py-2.5 text-slate-600">
                      {row.unattempted}
                    </td>
                    <td className="px-2 py-2.5 font-medium">
                      {row.accuracyPercent}%
                    </td>
                    <td className="py-2.5 pl-2 text-right font-bold text-slate-900">
                      {row.netScore} / {row.maxScore}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Question-by-Question Review */}
      <section className="mt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Question Review ({filteredQuestions.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["all", "All"],
                  ["incorrect", "Incorrect"],
                  ["unanswered", "Unanswered"],
                  ["correct", "Correct"],
                  ["canceled", "Cancelled"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    filter === key
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Bilingual Toggle */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setLanguage("mr")}
                className={`rounded-md px-2 py-1 ${
                  language === "mr"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`rounded-md px-2 py-1 ${
                  language === "en"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>

        {bookmarkError && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-800"
          >
            {bookmarkError}
          </div>
        )}

        <div className="mt-4 space-y-4">
          {filteredQuestions.map((q) => {
            const outcome = classifyQuestion(q);
            const primary = language === "mr" ? q.marathi : q.english;
            const fallback = language === "mr" ? q.english : q.marathi;
            const content = primary.question ? primary : fallback;
            const isBookmarked = Boolean(
              bookmarkedByQuestionId[q.sourceQuestionId]
            );

            return (
              <article
                key={q.attemptQuestionId}
                onCopy={preventQuestionCopy}
                onCut={preventQuestionCopy}
                className={`${QUESTION_NO_SELECT_CLASS} rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
                      Q.{q.displayOrder}
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {q.subject}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!q.isCanceled && (
                      <button
                        type="button"
                        disabled={pendingBookmarkId === q.sourceQuestionId}
                        aria-pressed={isBookmarked}
                        onClick={() => void toggleBookmark(q.sourceQuestionId)}
                        className={`rounded-lg border px-2.5 py-0.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
                          isBookmarked
                            ? "border-amber-300 bg-amber-50 text-amber-800"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {isBookmarked ? "★ Bookmarked" : "☆ Bookmark"}
                      </button>
                    )}

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        outcome === "correct"
                          ? "bg-emerald-50 text-emerald-800"
                          : outcome === "incorrect"
                            ? "bg-rose-50 text-rose-800"
                            : outcome === "canceled"
                              ? "bg-amber-50 text-amber-900"
                              : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {outcome === "correct"
                        ? `Correct (+${q.marksPositive})`
                        : outcome === "incorrect"
                          ? `Incorrect (-${q.marksNegative})`
                          : outcome === "canceled"
                            ? "Cancelled (0)"
                            : "Unanswered (0)"}
                    </span>
                  </div>
                </div>

                <QuestionBody
                  content={content}
                  hasImage={q.hasImage}
                  imageUrl={q.imageUrl}
                  imageDescription={q.imageDescription}
                  questionNumber={q.displayOrder}
                  stemClassName="mt-3 whitespace-pre-line text-sm leading-relaxed font-medium text-slate-900 sm:text-base"
                />

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {content.options.map((optText, idx) => {
                    const optNum = idx + 1;
                    const isCorrectOpt = !q.isCanceled && q.correctOption === optNum;
                    const isSelectedOpt = q.selectedOption === optNum;

                    let style = "border-slate-200 bg-slate-50/40 text-slate-700";
                    if (isCorrectOpt) {
                      style =
                        "border-emerald-500 bg-emerald-50 font-semibold text-emerald-950";
                    } else if (isSelectedOpt && !isCorrectOpt) {
                      style =
                        "border-rose-400 bg-rose-50 font-semibold text-rose-950";
                    }

                    return (
                      <div
                        key={optNum}
                        className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs sm:text-sm ${style}`}
                      >
                        <span className="font-bold">{optNum}.</span>
                        <span className="flex-1 whitespace-pre-line">
                          {optText}
                        </span>
                        {isCorrectOpt && (
                          <span className="shrink-0 text-[11px] font-bold text-emerald-700">
                            ✓ Answer
                          </span>
                        )}
                        {isSelectedOpt && !isCorrectOpt && (
                          <span className="shrink-0 text-[11px] font-bold text-rose-700">
                            ✗ Yours
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <ExplanationCard
                  questionId={q.sourceQuestionId}
                  explanationMar={q.explanationMar}
                  explanationEn={q.explanationEn}
                  explanationImageUrl={q.explanationImageUrl}
                  explanationImageAlt={q.explanationImageAlt}
                  language={language}
                  defaultExpanded={
                    outcome === "incorrect" || outcome === "unanswered"
                  }
                />

                <ReportIssueButton questionId={q.sourceQuestionId} />
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}