"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { AttemptLanguage } from "@/features/prep/repositories/attemptRepository";
import type { SerializedAttemptQuestion } from "@/features/prep/server/attemptSerializer";
import type { AttemptScoreSummary } from "@/features/prep/domain/attemptScoring";
import { QuestionCard } from "@/features/prep/components/attempt/QuestionCard";
import {
  preventQuestionCopy,
  QUESTION_NO_SELECT_CLASS,
  QuestionBody,
} from "@/features/prep/components/QuestionBody";
import { ExplanationCard } from "@/features/prep/components/ExplanationCard";
import { ReportIssueButton } from "@/components/feedback/ReportIssueButton";
import type { GuestSampleExplanation } from "@/app/api/prep/guest-sample/score/route";

interface ScoreResponse {
  summary: AttemptScoreSummary;
  answerKeys: Record<string, number | null>;
  explanations?: Record<string, GuestSampleExplanation>;
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function GuestSampleRunner() {
  const [questions, setQuestions] = useState<SerializedAttemptQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [language, setLanguage] = useState<AttemptLanguage>("mr");
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ScoreResponse | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/prep/guest-sample");
        if (!res.ok) throw new Error("LOAD_FAILED");
        const data = (await res.json()) as {
          durationSeconds: number;
          questions: SerializedAttemptQuestion[];
        };
        if (!active) return;
        setQuestions(data.questions);
        setRemainingSeconds(data.durationSeconds);
      } catch {
        if (active) setErrorMsg("Could not load guest sample right now.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current || submitting || result || questions.length === 0) {
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setErrorMsg(null);
    const answers: Record<string, number | null> = {};
    for (const q of questions) {
      answers[q.sourceQuestionId] = q.selectedOption;
    }

    try {
      const res = await fetch("/api/prep/guest-sample/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      if (!res.ok) throw new Error("SCORE_FAILED");
      const data = (await res.json()) as ScoreResponse;
      setResult(data);
    } catch {
      setErrorMsg("Could not evaluate sample. Please retry.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [questions, result, submitting]);

  useEffect(() => {
    if (loading || result || remainingSeconds === null) return;
    if (remainingSeconds <= 0) {
      if (!submitting) {
        const timer = setTimeout(() => {
          void handleSubmit();
        }, 0);
        return () => clearTimeout(timer);
      }
      return;
    }
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, result, remainingSeconds, submitting, handleSubmit]);

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-slate-600">
        Loading 25-Question Guest Sample...
      </main>
    );
  }

  if (errorMsg && questions.length === 0) {
    return (
      <main className="mx-auto max-w-lg px-4 py-12 text-center">
        <p className="text-sm font-medium text-rose-700">{errorMsg}</p>
        <Link
          href="/prep"
          className="mt-4 inline-flex rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
        >
          Back to MPSC Prep
        </Link>
      </main>
    );
  }

  if (result) {
    const { summary, answerKeys, explanations } = result;
    return (
      <div className="bg-blueprint-light min-h-screen">
        <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
          <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
              Free Guest Sample • 25 Questions
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
              Score: {summary.netScore} / {summary.maxScore}
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              {summary.correctCount} correct • {summary.incorrectCount} incorrect •{" "}
              {summary.unattemptedCount} unanswered • {summary.accuracyPercent}% accuracy
            </p>
          </div>
          <Link
            href="/auth/login?next=/prep/previous-papers"
            className="inline-flex items-center justify-center rounded-xl bg-[#FF6B00] px-5 py-3 text-xs font-semibold text-white shadow-xs hover:bg-[#e56000]"
          >
            Sign in free to unlock all papers &amp; Mistake Notebook
          </Link>
        </section>

        <div className="mt-6 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Answer Key Review ({questions.length})
          </h2>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setLanguage("mr")}
              className={`rounded-md px-2 py-1 ${language === "mr" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"}`}
            >
              मराठी
            </button>
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`rounded-md px-2 py-1 ${language === "en" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"}`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {questions.map((q) => {
            const primary = language === "mr" ? q.marathi : q.english;
            const fallback = language === "mr" ? q.english : q.marathi;
            const content = primary.question ? primary : fallback;
            const correctOpt = answerKeys[q.sourceQuestionId] ?? null;
            const exp = explanations?.[q.sourceQuestionId];
            const isWrongOrUnanswered =
              q.selectedOption === null ||
              (correctOpt !== null && q.selectedOption !== correctOpt);

            return (
              <article
                key={q.sourceQuestionId}
                onCopy={preventQuestionCopy}
                onCut={preventQuestionCopy}
                className={`${QUESTION_NO_SELECT_CLASS} rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5`}
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-slate-900 px-2.5 py-0.5 font-bold text-white">
                      Q.{q.displayOrder}
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
                      {q.subject}
                    </span>
                  </div>
                  <span className="font-semibold text-slate-700">
                    {q.selectedOption === null
                      ? "Unanswered"
                      : q.selectedOption === correctOpt
                        ? `Correct (+${q.marksPositive})`
                        : `Incorrect (-${q.marksNegative})`}
                  </span>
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
                    const isCorrect = correctOpt === optNum;
                    const isWrong = q.selectedOption === optNum && !isCorrect;
                    return (
                      <div
                        key={optNum}
                        className={`flex items-start gap-2 rounded-xl border p-3 text-xs sm:text-sm ${
                          isCorrect
                            ? "border-emerald-500 bg-emerald-50 font-semibold text-emerald-950"
                            : isWrong
                              ? "border-rose-400 bg-rose-50 font-semibold text-rose-950"
                              : "border-slate-200 bg-slate-50/40 text-slate-700"
                        }`}
                      >
                        <span className="font-bold">{optNum}.</span>
                        <span className="flex-1 whitespace-pre-line">{optText}</span>
                      </div>
                    );
                  })}
                </div>

                <ExplanationCard
                  questionId={q.sourceQuestionId}
                  explanationMar={exp?.explanationMar}
                  explanationEn={exp?.explanationEn}
                  explanationImageUrl={exp?.explanationImageUrl}
                  explanationImageAlt={exp?.explanationImageAlt}
                  language={language}
                  defaultExpanded={!q.isCanceled && isWrongOrUnanswered}
                />

                <ReportIssueButton questionId={q.sourceQuestionId} />
              </article>
            );
          })}
        </div>

        <section className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Save your attempt history &amp; track mistakes
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              Sign in free to save scores, bookmark tricky PYQs, and unlock all 100-question papers.
            </p>
          </div>
          <Link
            href="/auth/login?next=/prep/previous-papers"
            className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
          >
            Sign in free to save history →
          </Link>
        </section>
        </main>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => q.selectedOption !== null).length;

  return (
    <main className="bg-blueprint-light min-h-screen pb-10">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-2.5">
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">
              Start 15-Min Free Mock
            </h1>
            <p className="text-[11px] text-slate-500">
              25 real Group C PYQs • No sign-in required • Q.{currentIndex + 1}/
              {questions.length} ({answeredCount} answered)
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setLanguage("mr")}
                className={`rounded-md px-2 py-1 ${language === "mr" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"}`}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`rounded-md px-2 py-1 ${language === "en" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"}`}
              >
                EN
              </button>
            </div>
            {remainingSeconds !== null && (
              <span
                aria-label="Time remaining"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs font-bold text-slate-900"
              >
                {formatClock(remainingSeconds)}
              </span>
            )}
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmit()}
              className="rounded-lg bg-[#FF6B00] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#e56000] disabled:opacity-60"
            >
              {submitting ? "Scoring..." : "Submit"}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto mt-4 max-w-4xl space-y-4 px-4">
        {errorMsg && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-800">
            {errorMsg}
          </div>
        )}

        {currentQuestion && (
          <QuestionCard
            question={currentQuestion}
            language={language}
            mode="exam"
            disabled={submitting}
            checkingPractice={false}
            onSelectOption={(opt) =>
              setQuestions((prev) =>
                prev.map((q, idx) =>
                  idx === currentIndex ? { ...q, selectedOption: opt } : q
                )
              )
            }
            onCheckPractice={() => {}}
          />
        )}

        <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
          >
            ← Previous
          </button>
          <button
            type="button"
            disabled={!currentQuestion || currentQuestion.selectedOption === null}
            onClick={() =>
              setQuestions((prev) =>
                prev.map((q, idx) =>
                  idx === currentIndex ? { ...q, selectedOption: null } : q
                )
              )
            }
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={currentIndex >= questions.length - 1}
            onClick={() =>
              setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
            }
            className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white disabled:opacity-40"
          >
            Next →
          </button>
        </div>

        <div
          aria-label="Guest sample question jump list"
          className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs"
        >
          {questions.map((q, idx) => (
            <button
              key={q.sourceQuestionId}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`h-8 w-8 rounded-lg border text-xs font-bold ${
                idx === currentIndex
                  ? "border-slate-900 bg-slate-900 text-white"
                  : q.selectedOption !== null
                    ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              {q.displayOrder}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
