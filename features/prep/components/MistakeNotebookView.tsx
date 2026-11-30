/**
 * @file MistakeNotebookView.tsx
 * @description
 * Client interactive workspace for `/prep/mistakes`.
 *
 * Design Notes for Future Maintainers:
 * - Tracks both WRONG selections and UNATTEMPTED (skipped) non-cancelled questions
 *   from submitted attempts so aspirants see all knowledge gaps in negative-marking exams.
 * - `wrongCount` preserves historical miss frequency even after a question transitions
 *   from `needs_practice` -> `improved` during a Practice retry drill.
 */
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type {
  MistakeMissReasonFilter,
  MistakeNotebookItem,
  MistakeNotebookSummary,
  MistakeStatusFilter,
} from "@/features/prep/repositories/studyToolsRepository";
import type { AttemptLanguage } from "@/features/prep/repositories/attemptRepository";

interface MistakeNotebookViewProps {
  initialItems: MistakeNotebookItem[];
  initialSummary: MistakeNotebookSummary;
}

export function MistakeNotebookView({
  initialItems,
  initialSummary,
}: MistakeNotebookViewProps) {
  const router = useRouter();
  const [items] = useState<MistakeNotebookItem[]>(initialItems);
  const [language, setLanguage] = useState<AttemptLanguage>("mr");
  const [statusFilter, setStatusFilter] =
    useState<MistakeStatusFilter>("needs_practice");
  const [missReasonFilter, setMissReasonFilter] =
    useState<MistakeMissReasonFilter>("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("");
  const [launching, setLaunching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (missReasonFilter !== "all" && item.missType !== missReasonFilter) {
        return false;
      }
      if (subjectFilter && item.subject !== subjectFilter) return false;
      return true;
    });
  }, [items, statusFilter, missReasonFilter, subjectFilter]);

  const retryEligibleCount = useMemo(() => {
    return items.filter((item) => {
      if (item.status !== "needs_practice") return false;
      if (missReasonFilter !== "all" && item.missType !== missReasonFilter) {
        return false;
      }
      if (subjectFilter && item.subject !== subjectFilter) return false;
      return true;
    }).length;
  }, [items, missReasonFilter, subjectFilter]);

  async function handleStartRetry() {
    if (retryEligibleCount === 0 || launching) return;
    setLaunching(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/prep/mistakes/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subjectFilter || undefined,
          missReason: missReasonFilter,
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
        setLaunching(false);
        return;
      }

      router.push(`/prep/attempts/${data.attemptId}`);
    } catch {
      setErrorMsg("Network error launching Mistake Retry drill.");
      setLaunching(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Header Band */}
      <section className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-800 ring-1 ring-rose-200/80">
              {initialSummary.needsPracticeCount} Needs Practice
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200/80">
              {initialSummary.improvedCount} Improved
            </span>
          </div>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Mistake Notebook
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track weak questions across papers, retry them in Practice Mode, and
            mark recovery once solved correctly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={retryEligibleCount === 0 || launching}
            onClick={() => void handleStartRetry()}
            className="inline-flex items-center justify-center rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {launching
              ? "Starting Retry..."
              : `Retry Needs Practice (${Math.min(retryEligibleCount, 50)})`}
          </button>
          <Link
            href="/prep/bookmarks"
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
          >
            Bookmarks
          </Link>
        </div>
      </section>

      {/* Explanatory Hint Banner: Wrong + Unattempted Policy */}
      <div
        role="note"
        className="mt-4 rounded-2xl border border-amber-200/90 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-950 sm:text-sm"
      >
        <strong className="font-bold">Why unattempted questions appear here:</strong>{" "}
        In MPSC&apos;s negative-marking exams, skipping a question usually signals
        an unsure concept. Your Mistake Notebook automatically collects both{" "}
        <span className="font-semibold">wrong choices</span> (
        {initialSummary.wrongCount}) and{" "}
        <span className="font-semibold">unattempted questions</span> (
        {initialSummary.unattemptedCount}) from submitted papers. Answering an
        item correctly in a Practice retry moves it to{" "}
        <span className="font-semibold text-emerald-800">Improved</span> while
        keeping your historical miss count visible.
      </div>

      {/* Filter & Language Bar */}
      <section className="mt-4 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Pills */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["needs_practice", `Needs Practice (${initialSummary.needsPracticeCount})`],
                ["improved", `Improved (${initialSummary.improvedCount})`],
                ["all", `All (${initialSummary.totalCount})`],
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

          {/* Miss Reason Filter */}
          <select
            aria-label="Filter by miss reason"
            value={missReasonFilter}
            onChange={(e) =>
              setMissReasonFilter(e.target.value as MistakeMissReasonFilter)
            }
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
          >
            <option value="all">Wrong &amp; Unattempted</option>
            <option value="wrong">Wrong Choice Only</option>
            <option value="unattempted">Unattempted Only</option>
          </select>

          {/* Subject Filter */}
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
            {initialSummary.totalCount === 0
              ? "No Mistake Items Recorded Yet"
              : "No Questions Match Current Filters"}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            {initialSummary.totalCount === 0
              ? "Submit a Previous Year Paper in Exam or Practice Mode—any wrong or unattempted questions will appear here automatically."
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
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6"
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

                <p className="font-devanagari mt-3 whitespace-pre-line text-sm font-medium text-slate-900 sm:text-base">
                  {content.question}
                </p>

                {item.hasImage && item.imageUrl && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={
                        item.imageDescription ??
                        `Diagram for question ${item.qNo}`
                      }
                      className="mx-auto max-h-72 w-auto max-w-full rounded-lg object-contain"
                    />
                  </div>
                )}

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
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
