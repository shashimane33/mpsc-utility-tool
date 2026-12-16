/**
 * @file MistakeNotebookView.tsx
 * @description
 * Client interactive workspace for `/prep/mistakes` (Step 6B 2-Section Split).
 *
 * Design Notes for Future Maintainers:
 * - Separates mistakes cleanly into two distinct top-level sections:
 *   1. **Incorrect** (`missType === 'wrong'` — user chose a wrong option)
 *   2. **Unattempted** (`missType === 'unattempted'` — user skipped in negative-marking paper)
 * - Allows launching a targeted Practice Mode retry session for Incorrect only,
 *   Unattempted only, or All Needs-Practice items so skipped questions never pollute
 *   wrong-answer drills unless explicitly chosen.
 * - `wrongCount` preserves historical miss frequency even after a question transitions
 *   from `needs_practice` -> `improved` during a Practice retry drill.
 */
"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type {
  MistakeMissReasonFilter,
  MistakeNotebookItem,
  MistakeNotebookSummary,
  MistakeStatusFilter,
} from "@/features/prep/repositories/studyToolsRepository";
import type { AttemptLanguage } from "@/features/prep/repositories/attemptRepository";
import {
  preventQuestionCopy,
  QUESTION_NO_SELECT_CLASS,
  QuestionBody,
} from "@/features/prep/components/QuestionBody";
import { ExplanationCard } from "@/features/prep/components/ExplanationCard";

interface MistakeNotebookViewProps {
  initialItems: MistakeNotebookItem[];
  initialSummary: MistakeNotebookSummary;
}

type MistakeSectionTab = "wrong" | "unattempted";

export function MistakeNotebookView({
  initialItems,
  initialSummary,
}: MistakeNotebookViewProps) {
  const router = useRouter();
  const [items] = useState<MistakeNotebookItem[]>(initialItems);
  const [language, setLanguage] = useState<AttemptLanguage>("mr");
  // Default to Incorrect tab unless user only has Unattempted items
  const [activeSection, setActiveSection] = useState<MistakeSectionTab>(
    initialSummary.wrongCount === 0 && initialSummary.unattemptedCount > 0
      ? "unattempted"
      : "wrong"
  );
  const [statusFilter, setStatusFilter] =
    useState<MistakeStatusFilter>("needs_practice");
  const [subjectFilter, setSubjectFilter] = useState<string>("");
  const [launchingTarget, setLaunchingTarget] =
    useState<MistakeMissReasonFilter | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const launchingRef = useRef(false);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (item.missType !== activeSection) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (subjectFilter && item.subject !== subjectFilter) return false;
      return true;
    });
  }, [items, activeSection, statusFilter, subjectFilter]);

  const sectionNeedsPracticeCount = useMemo(() => {
    return items.filter((item) => {
      if (item.missType !== activeSection) return false;
      if (item.status !== "needs_practice") return false;
      if (subjectFilter && item.subject !== subjectFilter) return false;
      return true;
    }).length;
  }, [items, activeSection, subjectFilter]);

  const allNeedsPracticeCount = useMemo(() => {
    return items.filter((item) => {
      if (item.status !== "needs_practice") return false;
      if (subjectFilter && item.subject !== subjectFilter) return false;
      return true;
    }).length;
  }, [items, subjectFilter]);

  const sectionNeedsCountUnfiltered =
    activeSection === "wrong"
      ? initialSummary.incorrectNeedsPracticeCount
      : initialSummary.unattemptedNeedsPracticeCount;
  const sectionImprovedCountUnfiltered =
    activeSection === "wrong"
      ? initialSummary.incorrectImprovedCount
      : initialSummary.unattemptedImprovedCount;
  const sectionTotalCountUnfiltered =
    activeSection === "wrong"
      ? initialSummary.wrongCount
      : initialSummary.unattemptedCount;

  async function handleStartRetry(targetReason: MistakeMissReasonFilter) {
    const count =
      targetReason === "all" ? allNeedsPracticeCount : sectionNeedsPracticeCount;
    if (count === 0 || launchingRef.current || launchingTarget !== null) return;

    launchingRef.current = true;
    setLaunchingTarget(targetReason);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/prep/mistakes/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subjectFilter || undefined,
          missReason: targetReason,
          includeImproved: false,
          language,
          limit: 50,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        attemptId?: string;
        error?: { message?: string };
      } | null;

      if (!res.ok || !data?.attemptId) {
        setErrorMsg(
          data?.error?.message ?? "Could not launch Mistake Retry drill."
        );
        launchingRef.current = false;
        setLaunchingTarget(null);
        return;
      }

      router.push(`/prep/attempts/${data.attemptId}`);
    } catch {
      setErrorMsg("Network error launching Mistake Retry drill.");
      launchingRef.current = false;
      setLaunchingTarget(null);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Header Band */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-800 ring-1 ring-rose-200/80">
              {initialSummary.wrongCount} Incorrect
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800 ring-1 ring-slate-200">
              {initialSummary.unattemptedCount} Unattempted
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200/80">
              {initialSummary.improvedCount} Improved
            </span>
          </div>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Mistake Notebook
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review incorrect choices separately from skipped questions, and launch
            focused Practice Mode retries to turn gaps into mastery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={sectionNeedsPracticeCount === 0 || launchingTarget !== null}
            onClick={() => void handleStartRetry(activeSection)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {launchingTarget === activeSection
              ? "Starting Retry..."
              : activeSection === "wrong"
                ? `Retry Incorrect (${Math.min(sectionNeedsPracticeCount, 50)})`
                : `Retry Unattempted (${Math.min(sectionNeedsPracticeCount, 50)})`}
          </button>

          {allNeedsPracticeCount > sectionNeedsPracticeCount && (
            <button
              type="button"
              disabled={allNeedsPracticeCount === 0 || launchingTarget !== null}
              onClick={() => void handleStartRetry("all")}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {launchingTarget === "all"
                ? "Starting..."
                : `Retry All (${Math.min(allNeedsPracticeCount, 50)})`}
            </button>
          )}

          <Link
            href="/prep/custom-practice"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
          >
            Custom Practice
          </Link>
        </div>
      </section>

      {/* Primary Two-Section Split Tabs: Incorrect vs Unattempted */}
      <section
        aria-label="Mistake Notebook Sections"
        className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeSection === "wrong"}
          onClick={() => setActiveSection("wrong")}
          className={`flex items-center justify-between rounded-2xl border p-4 text-left transition-all ${
            activeSection === "wrong"
              ? "border-rose-300 bg-rose-50/60 ring-2 ring-rose-500/20"
              : "border-slate-200 bg-white hover:border-slate-300"
          }`}
        >
          <div>
            <span className="text-xs font-bold uppercase tracking-wide text-rose-700">
              Section 1 • Wrong Selections
            </span>
            <h2 className="mt-0.5 text-base font-extrabold text-slate-900">
              Incorrect ({initialSummary.wrongCount})
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {initialSummary.incorrectNeedsPracticeCount} needs practice •{" "}
              {initialSummary.incorrectImprovedCount} improved
            </p>
          </div>
          <span
            className={`rounded-xl px-3 py-1 text-xs font-bold ${
              activeSection === "wrong"
                ? "bg-rose-600 text-white"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {activeSection === "wrong" ? "Viewing" : "Open"}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSection === "unattempted"}
          onClick={() => setActiveSection("unattempted")}
          className={`flex items-center justify-between rounded-2xl border p-4 text-left transition-all ${
            activeSection === "unattempted"
              ? "border-slate-900 bg-slate-900/5 ring-2 ring-slate-900/15"
              : "border-slate-200 bg-white hover:border-slate-300"
          }`}
        >
          <div>
            <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
              Section 2 • Skipped / Left Blank
            </span>
            <h2 className="mt-0.5 text-base font-extrabold text-slate-900">
              Unattempted ({initialSummary.unattemptedCount})
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {initialSummary.unattemptedNeedsPracticeCount} needs practice •{" "}
              {initialSummary.unattemptedImprovedCount} improved
            </p>
          </div>
          <span
            className={`rounded-xl px-3 py-1 text-xs font-bold ${
              activeSection === "unattempted"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {activeSection === "unattempted" ? "Viewing" : "Open"}
          </span>
        </button>
      </section>

      {/* Section Hint Banner */}
      <div
        role="note"
        className="mt-4 rounded-2xl border border-amber-200/90 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-950 sm:text-sm"
      >
        {activeSection === "wrong" ? (
          <>
            <strong className="font-bold">Incorrect Answers Section:</strong>{" "}
            Questions where you selected a wrong option in Exam or Practice Mode.
            Solving an item correctly in a Practice retry moves it to{" "}
            <span className="font-semibold text-emerald-800">Improved</span>{" "}
            while keeping your historical miss count visible.
          </>
        ) : (
          <>
            <strong className="font-bold">Unattempted Questions Section:</strong>{" "}
            Non-cancelled questions you left blank on submission. Because MPSC
            Prelims applies negative marking, skipped questions highlight concepts
            worth mastering separately from wrong-answer traps.
          </>
        )}
      </div>

      {/* Filter & Language Bar */}
      <section className="mt-4 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["needs_practice", `Needs Practice (${sectionNeedsCountUnfiltered})`],
                ["improved", `Improved (${sectionImprovedCountUnfiltered})`],
                ["all", `All (${sectionTotalCountUnfiltered})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === key
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
          >
            <option value="">All Subjects</option>
            {initialSummary.subjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
        </div>

        {/* Bilingual Toggle */}
        <div className="inline-flex self-start rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold lg:self-auto">
          <button
            type="button"
            onClick={() => setLanguage("mr")}
            className={`rounded-md px-2.5 py-1 ${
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
            className={`rounded-md px-2.5 py-1 ${
              language === "en"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600"
            }`}
          >
            EN
          </button>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
        >
          {errorMsg}
        </div>
      )}

      {/* Items List */}
      {filteredItems.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <h2 className="text-base font-bold text-slate-900">
            {sectionTotalCountUnfiltered === 0
              ? activeSection === "wrong"
                ? "No Incorrect Questions Recorded"
                : "No Unattempted Questions Recorded"
              : "No Questions Match Current Filters"}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            {sectionTotalCountUnfiltered === 0
              ? activeSection === "wrong"
                ? "Wrong answers from submitted papers and Practice checks appear here automatically."
                : "Skipped non-cancelled questions from submitted papers appear here automatically."
              : "Try switching between Needs Practice, Improved, or All filters above."}
          </p>
          <Link
            href="/prep/previous-papers"
            className="mt-4 inline-flex rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Solve a Previous Year Paper
          </Link>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {filteredItems.map((item) => {
            const primary = language === "mr" ? item.marathi : item.english;
            const fallback = language === "mr" ? item.english : item.marathi;
            const content = primary.question ? primary : fallback;

            return (
              <article
                key={item.mistakeItemId}
                onCopy={preventQuestionCopy}
                onCut={preventQuestionCopy}
                className={`${QUESTION_NO_SELECT_CLASS} rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
                      Q.{item.qNo}
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {item.subject}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {item.examTitle} ({item.examYear})
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        item.missType === "unattempted"
                          ? "bg-slate-100 text-slate-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {item.missType === "unattempted"
                        ? "Unattempted (Skipped)"
                        : `Wrong Choice (Opt ${item.lastWrongSelectedOption})`}
                    </span>

                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                      Missed {item.wrongCount}x
                    </span>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        item.status === "improved"
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-rose-100 text-rose-900"
                      }`}
                    >
                      {item.status === "improved"
                        ? "Improved"
                        : "Needs Practice"}
                    </span>
                  </div>
                </div>

                <QuestionBody
                  content={content}
                  hasImage={item.hasImage}
                  imageUrl={item.imageUrl}
                  imageDescription={item.imageDescription}
                  questionNumber={item.qNo}
                  stemClassName="font-devanagari mt-3 whitespace-pre-line text-sm font-medium text-slate-900 sm:text-base"
                />

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {content.options.map((optText, idx) => {
                    const optNum = idx + 1;
                    const isCorrect = item.correctOption === optNum;
                    const wasLastWrongChoice =
                      item.missType === "wrong" &&
                      item.lastWrongSelectedOption === optNum;

                    let cardStyle =
                      "border-slate-200 bg-slate-50/40 text-slate-700";
                    if (isCorrect) {
                      cardStyle =
                        "border-emerald-500 bg-emerald-50 font-semibold text-emerald-950";
                    } else if (wasLastWrongChoice) {
                      cardStyle =
                        "border-rose-400 bg-rose-50 font-semibold text-rose-950";
                    }

                    return (
                      <div
                        key={optNum}
                        className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs sm:text-sm ${cardStyle}`}
                      >
                        <span className="font-bold">{optNum}.</span>
                        <span className="flex-1 whitespace-pre-line">
                          {optText}
                        </span>
                        {isCorrect && (
                          <span className="shrink-0 text-[11px] font-bold text-emerald-700">
                            ✓ Official Answer
                          </span>
                        )}
                        {wasLastWrongChoice && !isCorrect && (
                          <span className="shrink-0 text-[11px] font-bold text-rose-700">
                            ✗ Your Choice
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <ExplanationCard
                  questionId={item.questionId}
                  explanationMar={item.explanationMar}
                  explanationEn={item.explanationEn}
                  explanationImageUrl={item.explanationImageUrl}
                  explanationImageAlt={item.explanationImageAlt}
                  language={language}
                  defaultExpanded={false}
                />
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
