"use client";

import { useState } from "react";
import Link from "next/link";
import type { HeroPreviewQuestion } from "@/features/prep/repositories/heroPreviewRepository";
import {
  preventQuestionCopy,
  QUESTION_NO_SELECT_CLASS,
} from "@/features/prep/components/QuestionBody";
import { ExplanationCard } from "@/features/prep/components/ExplanationCard";

interface HeroMiniQuizProps {
  questions: HeroPreviewQuestion[];
}

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

function formatPositive(val: number): string {
  return Number.isInteger(val) ? val.toFixed(1) : String(val);
}

export function HeroMiniQuiz({ questions }: HeroMiniQuizProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [language, setLanguage] = useState<"mr" | "en">("mr");
  const [selectedByIndex, setSelectedByIndex] = useState<
    Record<number, number>
  >({});
  const [completed, setCompleted] = useState(false);

  if (questions.length === 0) {
    return (
      <div
        data-testid="hero-mini-quiz-fallback"
        className="relative rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xl shadow-slate-900/5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-200">
            Exam Desk Preview
          </span>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 tabular-nums">
            +1.0 / -0.25 Marking
          </span>
        </div>
        <h2 className="mt-3 text-lg font-extrabold text-slate-900">
          25-Question Bilingual MPSC Group C Mock
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Practice verified previous year questions with instant Marathi /
          English toggle and official MPSC negative-marking evaluation.
        </p>
        <div className="mt-4 grid grid-cols-4 gap-2">
          {OPTION_LETTERS.map((letter) => (
            <div
              key={letter}
              className="flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-700"
            >
              {letter}
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
          <span className="text-xs font-medium text-slate-500">
            15-Min Timed • No sign-in required
          </span>
          <Link
            href="/prep/sample"
            className="inline-flex min-h-[40px] items-center rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#e56000]"
          >
            Start 15-Min Free Mock →
          </Link>
        </div>
      </div>
    );
  }

  if (completed) {
    let correctCount = 0;
    let netMarks = 0;
    questions.forEach((item, idx) => {
      const choice = selectedByIndex[idx];
      if (choice === undefined) return;
      if (choice === item.correctOption) {
        correctCount += 1;
        netMarks += item.marksPositive;
      } else {
        netMarks -= item.marksNegative;
      }
    });
    const formattedNet = `${netMarks >= 0 ? "+" : ""}${netMarks.toFixed(2)}`;

    return (
      <div
        data-testid="hero-mini-quiz-complete"
        className="relative rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl shadow-slate-900/5"
      >
        <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200">
          5-Question Preview Complete
        </span>
        <h2 className="mt-4 text-2xl font-black tracking-tight text-slate-900">
          You scored {correctCount} / {questions.length}
        </h2>
        <p className="mt-1 text-sm font-semibold text-slate-700">
          Net Marks:{" "}
          <span className="font-mono font-extrabold text-[#FF6B00]">
            {formattedNet}
          </span>{" "}
          (official negative marking applied)
        </p>
        <p className="mt-3 text-xs leading-relaxed text-slate-600">
          Ready for a full 15-minute timed set? Try our 25-question curated
          Group C Prelims mock with zero sign-in required.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/prep/sample"
            className="inline-flex items-center justify-center rounded-xl bg-[#FF6B00] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#e56000]"
          >
            Try 25-Q Free Mock →
          </Link>
          <button
            type="button"
            onClick={() => {
              setSelectedByIndex({});
              setCurrentIndex(0);
              setCompleted(false);
            }}
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
          >
            Replay 5 Qs
          </button>
        </div>
      </div>
    );
  }

  const q = questions[currentIndex]!;
  const primary = language === "mr" ? q.marathi : q.english;
  const fallback = language === "mr" ? q.english : q.marathi;
  const content = primary.question ? primary : fallback;

  const selectedOpt = selectedByIndex[currentIndex];
  const isAnswered = selectedOpt !== undefined;
  const isUserCorrect = isAnswered && selectedOpt === q.correctOption;
  const correctLetter = OPTION_LETTERS[q.correctOption - 1] ?? "A";
  const positiveText = `+${formatPositive(q.marksPositive)}`;
  const negativeText = `-${q.marksNegative}`;

  function handleSelectOption(optNum: number) {
    if (isAnswered) return;
    setSelectedByIndex((prev) => ({ ...prev, [currentIndex]: optNum }));
  }

  function handleAdvance() {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      setCompleted(true);
    }
  }

  return (
    <div
      data-testid="hero-mini-quiz-question"
      onCopy={preventQuestionCopy}
      onCut={preventQuestionCopy}
      className={`${QUESTION_NO_SELECT_CLASS} relative rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xl shadow-slate-900/5`}
    >
      {/* Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="truncate rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 ring-1 ring-indigo-200/70">
            {q.subject}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
            Past paper • {q.examYear}
          </span>
        </div>

        {/* MR | EN Toggle */}
        <div
          role="group"
          aria-label="Question language"
          className="inline-flex shrink-0 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-bold"
        >
          <button
            type="button"
            aria-pressed={language === "mr"}
            onClick={() => setLanguage("mr")}
            className={`cursor-pointer rounded-md px-2.5 py-1 transition-colors ${
              language === "mr"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            MR
          </button>
          <button
            type="button"
            aria-pressed={language === "en"}
            onClick={() => setLanguage("en")}
            className={`cursor-pointer rounded-md px-2.5 py-1 transition-colors ${
              language === "en"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            EN
          </button>
        </div>
      </div>

      {/* Question Body */}
      <div className="mt-2.5 mb-3">
        {content.preamble && (
          <p className="mb-1.5 rounded-xl bg-slate-50 px-2.5 py-1.5 text-[11px] leading-snug text-slate-600">
            {content.preamble}
          </p>
        )}
        <div
          className={`space-y-1 text-sm font-bold text-slate-900 sm:text-[15px] ${
            language === "mr" ? "font-devanagari" : "leading-relaxed"
          }`}
        >
          {content.question
            .split("\n")
            .filter((line) => line.trim().length > 0)
            .map((line, idx) => (
              <p key={idx}>{line}</p>
            ))}
        </div>

        {content.matchPairs && content.matchPairs.length > 0 && (
          <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50/70 p-2 text-xs">
            <table className="w-full text-left">
              <tbody className="divide-y divide-slate-200/70">
                {content.matchPairs.map((pair, idx) => (
                  <tr key={idx}>
                    <td className="py-1 pr-2 font-semibold text-slate-700">
                      {pair.leftLabel} {pair.leftText}
                    </td>
                    <td className="py-1 pl-2 text-slate-700">
                      {pair.rightLabel} {pair.rightText}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4 Clickable Option Rows (single vertical stack) */}
      <div className="space-y-2">
        {content.options.slice(0, 4).map((optText, idx) => {
          const optNum = idx + 1;
          const letter = OPTION_LETTERS[idx] ?? String(optNum);
          const isCorrectOpt = optNum === q.correctOption;
          const isWrongChosen = isAnswered && selectedOpt === optNum && !isCorrectOpt;

          let rowStyle =
            "border-slate-200 bg-white text-slate-800 hover:border-amber-300 hover:bg-amber-50/40";
          let badgeStyle =
            "border-slate-300 bg-slate-50 text-slate-700";

          if (isAnswered) {
            if (isCorrectOpt) {
              rowStyle = "border-emerald-500 bg-emerald-50 text-emerald-900";
              badgeStyle = "border-emerald-500 bg-emerald-600 text-white";
            } else if (isWrongChosen) {
              rowStyle = "border-rose-400 bg-rose-50 text-rose-900";
              badgeStyle = "border-rose-400 bg-rose-600 text-white";
            } else {
              rowStyle = "border-slate-200 bg-slate-50/60 text-slate-500";
              badgeStyle = "border-slate-200 bg-slate-100 text-slate-400";
            }
          }

          return (
            <button
              key={optNum}
              type="button"
              disabled={isAnswered}
              onClick={() => handleSelectOption(optNum)}
              className={`flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-3 text-left text-sm leading-snug font-medium transition-colors disabled:cursor-default sm:min-h-[40px] sm:py-2.5 ${rowStyle}`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-extrabold ${badgeStyle}`}
              >
                {letter}
              </span>
              <span
                className={`min-w-0 flex-1 whitespace-pre-line ${
                  language === "mr" ? "font-devanagari leading-snug" : ""
                }`}
              >
                {optText}
              </span>
              {isAnswered && isCorrectOpt && (
                <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800 tabular-nums">
                  ✓ {positiveText}
                </span>
              )}
              {isWrongChosen && (
                <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-extrabold text-rose-800 tabular-nums">
                  {negativeText}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Instant Feedback Status + Optional Explanation */}
      {isAnswered && (
        <div className="mt-2.5">
          <div className="flex items-center justify-between gap-2">
            <p
              role="status"
              className={`min-w-0 text-xs font-bold tabular-nums ${
                isUserCorrect ? "text-emerald-700" : "text-rose-700"
              }`}
            >
              {isUserCorrect
                ? `Spot on! ${positiveText} mark`
                : `Not quite — the answer is ${correctLetter} (${negativeText})`}
            </p>

            <button
              type="button"
              onClick={handleAdvance}
              aria-label={
                currentIndex < questions.length - 1
                  ? "Next Question"
                  : "See Mini Score"
              }
              className="min-h-[36px] shrink-0 cursor-pointer whitespace-nowrap rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-slate-800"
            >
              {currentIndex < questions.length - 1 ? "Next →" : "Score →"}
            </button>
          </div>

          <ExplanationCard
            questionId={q.id}
            explanationMar={q.explanationMar}
            explanationEn={q.explanationEn ?? q.explanation}
            explanationImageUrl={q.explanationImageUrl}
            explanationImageAlt={q.explanationImageAlt}
            language={language}
            defaultExpanded={true}
          />

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-[11px] text-slate-600">
            <span>Sign in free for full 100-question papers &amp; Mistake Notebook</span>
            <Link
              href="/auth/login?next=/prep/previous-papers"
              className="shrink-0 font-semibold text-slate-900 underline decoration-slate-400 underline-offset-2 hover:text-slate-700"
            >
              Free sign in →
            </Link>
          </div>
        </div>
      )}

      {/* Card Footer */}
      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
        <div className="flex min-w-0 shrink-0 items-center gap-2">
          <span className="whitespace-nowrap text-[11px] font-medium text-slate-500 tabular-nums">
            Question {currentIndex + 1} of {questions.length}
            <span className="hidden sm:inline"> • No account needed</span>
          </span>
          <div className="flex shrink-0 items-center gap-1" aria-hidden="true">
            {questions.map((item, idx) => {
              const choice = selectedByIndex[idx];
              let dotClass = "w-1.5 bg-slate-200";
              if (idx === currentIndex) {
                dotClass = "w-4 bg-[#FF6B00]";
              } else if (choice !== undefined) {
                dotClass =
                  choice === item.correctOption
                    ? "w-1.5 bg-emerald-500"
                    : "w-1.5 bg-rose-400";
              }
              return (
                <span
                  key={item.id}
                  className={`h-1.5 rounded-full transition-all ${dotClass}`}
                />
              );
            })}
          </div>
        </div>

        {!isAnswered && (
          <button
            type="button"
            onClick={handleAdvance}
            aria-label="Skip"
            className="min-h-[40px] shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Skip →
          </button>
        )}
      </div>
    </div>
  );
}
