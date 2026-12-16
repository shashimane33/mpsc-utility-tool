/**
 * @file BookmarksView.tsx
 * @description
 * Client interactive workspace for `/prep/bookmarks`.
 * Supports bilingual Marathi/English toggle, subject filter, removing bookmarks,
 * and launching a Practice Mode drill from filtered or all bookmarked questions.
 */
"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { BookmarkedQuestionItem } from "@/features/prep/repositories/studyToolsRepository";
import type { AttemptLanguage } from "@/features/prep/repositories/attemptRepository";
import {
  preventQuestionCopy,
  QUESTION_NO_SELECT_CLASS,
  QuestionBody,
} from "@/features/prep/components/QuestionBody";
import { ExplanationCard } from "@/features/prep/components/ExplanationCard";

interface BookmarksViewProps {
  initialItems: BookmarkedQuestionItem[];
  initialSubjects: string[];
}

export function BookmarksView({
  initialItems,
  initialSubjects,
}: BookmarksViewProps) {
  const router = useRouter();
  const [items, setItems] = useState<BookmarkedQuestionItem[]>(initialItems);
  const [language, setLanguage] = useState<AttemptLanguage>("mr");
  const [subjectFilter, setSubjectFilter] = useState<string>("");
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [launching, setLaunching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const launchingRef = useRef(false);
  const removingRef = useRef<string | null>(null);

  const availableSubjects = useMemo(() => {
    const fromItems = new Set(items.map((i) => i.subject));
    for (const s of initialSubjects) {
      if (fromItems.has(s)) continue;
    }
    return Array.from(fromItems).sort((a, b) => a.localeCompare(b));
  }, [items, initialSubjects]);

  const filteredItems = useMemo(() => {
    if (!subjectFilter) return items;
    return items.filter((item) => item.subject === subjectFilter);
  }, [items, subjectFilter]);

  const activePracticeCount = useMemo(
    () => filteredItems.filter((i) => !i.isCanceled).length,
    [filteredItems]
  );

  async function handleRemove(questionId: string) {
    if (removingRef.current === questionId) return;
    removingRef.current = questionId;
    setRemovingId(questionId);
    setErrorMsg(null);
    const prevItems = items;
    setItems((curr) => curr.filter((item) => item.questionId !== questionId));

    try {
      const res = await fetch("/api/prep/bookmarks", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId }),
      });
      if (!res.ok) {
        throw new Error("REMOVE_FAILED");
      }
    } catch {
      setItems(prevItems);
      setErrorMsg("Could not remove bookmark. Please retry.");
    } finally {
      removingRef.current = null;
      setRemovingId(null);
    }
  }

  async function handleStartPractice() {
    if (activePracticeCount === 0 || launchingRef.current || launching) return;
    launchingRef.current = true;
    setLaunching(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/prep/bookmarks/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subjectFilter || undefined,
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
          data?.error?.message ?? "Could not start bookmark practice."
        );
        launchingRef.current = false;
        setLaunching(false);
        return;
      }

      router.push(`/prep/attempts/${data.attemptId}`);
    } catch {
      setErrorMsg("Network error starting practice session.");
      launchingRef.current = false;
      setLaunching(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Header Band */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200/80">
              Bookmarks • {items.length} Saved
            </span>
          </div>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Saved Bookmarks
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Revisit high-yield previous year questions or launch a dedicated
            Practice Mode drill from your saved list.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={activePracticeCount === 0 || launching}
            onClick={() => void handleStartPractice()}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {launching
              ? "Starting Practice..."
              : `Practice Bookmarked (${Math.min(activePracticeCount, 50)})`}
          </button>
          <Link
            href="/prep/mistakes"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
          >
            Mistake Notebook
          </Link>
        </div>
      </section>

      {/* Filter & Language Bar */}
      <section className="mt-5 flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="bookmark-subject-filter"
            className="text-xs font-semibold text-slate-600"
          >
            Subject:
          </label>
          <select
            id="bookmark-subject-filter"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
          >
            <option value="">All Subjects ({items.length})</option>
            {availableSubjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex self-start rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold sm:self-auto">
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

      {/* Question Cards */}
      {filteredItems.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <h2 className="text-base font-bold text-slate-900">
            No Bookmarked Questions Yet
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Tap &ldquo;Bookmark&rdquo; on any question during Practice Mode or
            after submitting a paper to save it here.
          </p>
          <Link
            href="/prep/previous-papers"
            className="mt-4 inline-flex rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Browse Previous Year Papers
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
                key={item.bookmarkId}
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

                  <button
                    type="button"
                    disabled={removingId === item.questionId}
                    onClick={() => void handleRemove(item.questionId)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                  >
                    Remove Bookmark
                  </button>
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
                    const isCorrect =
                      !item.isCanceled && item.correctOption === optNum;
                    return (
                      <div
                        key={optNum}
                        className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs sm:text-sm ${
                          isCorrect
                            ? "border-emerald-500 bg-emerald-50 font-semibold text-emerald-950"
                            : "border-slate-200 bg-slate-50/40 text-slate-700"
                        }`}
                      >
                        <span className="font-bold">{optNum}.</span>
                        <span className="flex-1 whitespace-pre-line">
                          {optText}
                        </span>
                        {isCorrect && (
                          <span className="shrink-0 text-[11px] font-bold text-emerald-700">
                            ✓ Answer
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
