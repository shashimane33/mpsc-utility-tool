/**
 * @file CustomPracticeBuilder.tsx
 * @description
 * Client workspace for `/prep/custom-practice` (Step 6B).
 *
 * Key Invariants:
 * - Practice Mode Only: no Exam Mode or countdown timer options.
 * - Zero Extra Round-Trips: all filter totals, unseen counts, and water-filling
 *   per-subject breakdowns are computed client-side from `initialMeta.cells`.
 * - Transparent 4-Session Cap UX: displays active sessions with Resume, Restart
 *   (`replaceAttemptId`), and Discard (`/api/prep/attempts/[id]/discard`), plus
 *   an explicit "Discard Oldest & Start New" prompt when at 4/4 sessions.
 */
"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LockedLink } from "@/components/LockedLink";
import type {
  ActiveCustomAttemptSummary,
  CustomPracticeMetadata,
} from "@/features/prep/repositories/customPracticeRepository";
import type { AttemptLanguage } from "@/features/prep/repositories/attemptRepository";
import {
  AllocationValidationError,
  computeWaterFillAllocation,
} from "@/features/prep/domain/customPracticeAllocator";
import { getExamGroupLabel, getStageLabel } from "@/features/prep/domain/slugs";

interface CustomPracticeBuilderProps {
  initialMeta: CustomPracticeMetadata;
  initialSubject?: string;
}

const COUNT_PRESETS = [10, 20, 30, 50] as const;

export function CustomPracticeBuilder({
  initialMeta,
  initialSubject,
}: CustomPracticeBuilderProps) {
  const router = useRouter();

  const [activeAttempts, setActiveAttempts] = useState<
    ActiveCustomAttemptSummary[]
  >(initialMeta.activeAttempts);
  const [selectedGroupKey, setSelectedGroupKey] = useState<string>("all");
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(() =>
    initialSubject && initialMeta.subjects.includes(initialSubject)
      ? [initialSubject]
      : []
  );
  const [requestedCountInput, setRequestedCountInput] = useState<string>("20");
  const [language, setLanguage] = useState<AttemptLanguage>("mr");

  const [starting, setStarting] = useState(false);
  const [busyAttemptId, setBusyAttemptId] = useState<string | null>(null);
  const startingRef = useRef(false);
  const busyAttemptRef = useRef<string | null>(null);
  const [capPromptOpen, setCapPromptOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedGroup = useMemo(() => {
    if (selectedGroupKey === "all") return null;
    const [examCode, stage] = selectedGroupKey.split("::");
    if (!examCode || !stage) return null;
    return { examCode, stage };
  }, [selectedGroupKey]);

  // Cells matching selected exam group/stage
  const groupCells = useMemo(() => {
    if (!selectedGroup) return initialMeta.cells;
    return initialMeta.cells.filter(
      (c) =>
        c.examCode === selectedGroup.examCode && c.stage === selectedGroup.stage
    );
  }, [initialMeta.cells, selectedGroup]);

  const availableYears = useMemo(() => {
    const set = new Set(groupCells.map((c) => c.examYear));
    return Array.from(set).sort((a, b) => b - a);
  }, [groupCells]);

  // Cells matching selected group/stage AND selected years
  const yearFilteredCells = useMemo(() => {
    const activeYears = selectedYears.filter((y) => availableYears.includes(y));
    if (activeYears.length === 0) return groupCells;
    const yearSet = new Set(activeYears);
    return groupCells.filter((c) => yearSet.has(c.examYear));
  }, [groupCells, selectedYears, availableYears]);

  // Per-subject totals & unseen counts under current group + year filters
  const subjectStats = useMemo(() => {
    const map = new Map<
      string,
      { subject: string; eligibleCount: number; unseenCount: number }
    >();
    for (const cell of yearFilteredCells) {
      const existing = map.get(cell.subject) ?? {
        subject: cell.subject,
        eligibleCount: 0,
        unseenCount: 0,
      };
      existing.eligibleCount += cell.eligibleCount;
      existing.unseenCount += cell.unseenCount;
      map.set(cell.subject, existing);
    }
    return Array.from(map.values()).sort((a, b) =>
      a.subject.localeCompare(b.subject)
    );
  }, [yearFilteredCells]);

  // Effective subjects (empty selection = All available subjects)
  const effectiveSubjectStats = useMemo(() => {
    const validSelected = selectedSubjects.filter((s) =>
      subjectStats.some((st) => st.subject === s)
    );
    if (validSelected.length === 0) return subjectStats;
    const set = new Set(validSelected);
    return subjectStats.filter((st) => set.has(st.subject));
  }, [subjectStats, selectedSubjects]);

  const totalEligible = useMemo(
    () =>
      effectiveSubjectStats.reduce((sum, item) => sum + item.eligibleCount, 0),
    [effectiveSubjectStats]
  );

  const totalUnseen = useMemo(
    () => effectiveSubjectStats.reduce((sum, item) => sum + item.unseenCount, 0),
    [effectiveSubjectStats]
  );

  const parsedRequestedCount = useMemo(() => {
    const n = Number(requestedCountInput);
    return Number.isInteger(n) ? n : NaN;
  }, [requestedCountInput]);

  const allocationPreview = useMemo(() => {
    if (
      !Number.isInteger(parsedRequestedCount) ||
      parsedRequestedCount < 1 ||
      parsedRequestedCount > initialMeta.maxQuestionsPerSession ||
      totalEligible === 0
    ) {
      return { ok: false as const, reason: null as string | null, data: null };
    }

    try {
      const data = computeWaterFillAllocation(
        effectiveSubjectStats.map((s) => ({
          subject: s.subject,
          available: s.eligibleCount,
        })),
        parsedRequestedCount
      );
      return { ok: true as const, reason: null, data };
    } catch (err) {
      if (err instanceof AllocationValidationError) {
        return { ok: false as const, reason: err.message, data: null };
      }
      return {
        ok: false as const,
        reason: "Unable to calculate question allocation.",
        data: null,
      };
    }
  }, [
    parsedRequestedCount,
    initialMeta.maxQuestionsPerSession,
    totalEligible,
    effectiveSubjectStats,
  ]);

  const countValidationError = useMemo(() => {
    if (totalEligible === 0) {
      return "No eligible published questions match the current filters.";
    }
    if (!Number.isInteger(parsedRequestedCount) || parsedRequestedCount < 1) {
      return "Enter a whole number of at least 1 question.";
    }
    if (parsedRequestedCount > initialMeta.maxQuestionsPerSession) {
      return `Maximum ${initialMeta.maxQuestionsPerSession} questions allowed per custom session.`;
    }
    if (parsedRequestedCount > totalEligible) {
      return `Requested ${parsedRequestedCount} questions, but only ${totalEligible} eligible questions are available for these filters.`;
    }
    return null;
  }, [
    totalEligible,
    parsedRequestedCount,
    initialMeta.maxQuestionsPerSession,
  ]);

  const atSessionCap = activeAttempts.length >= initialMeta.maxActiveAttempts;
  const oldestActiveAttempt = activeAttempts[0] ?? null;

  function toggleYear(year: number) {
    setSelectedYears((prev) =>
      prev.includes(year) ? prev.filter((y) => y !== year) : [...prev, year]
    );
  }

  function toggleSubject(subject: string) {
    setSelectedSubjects((prev) =>
      prev.includes(subject)
        ? prev.filter((s) => s !== subject)
        : [...prev, subject]
    );
  }

  async function handleDiscard(attemptId: string) {
    if (busyAttemptRef.current === attemptId) return;
    busyAttemptRef.current = attemptId;
    setBusyAttemptId(attemptId);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/prep/attempts/${attemptId}/discard`, {
        method: "POST",
      });
      if (!res.ok) {
        setErrorMsg("Could not discard that session. Please retry.");
        return;
      }
      setActiveAttempts((prev) => prev.filter((a) => a.id !== attemptId));
      setCapPromptOpen(false);
    } catch {
      setErrorMsg("Network error while discarding session.");
    } finally {
      busyAttemptRef.current = null;
      setBusyAttemptId(null);
    }
  }

  async function handleRestartAttempt(session: ActiveCustomAttemptSummary) {
    if (busyAttemptRef.current === session.id) return;
    busyAttemptRef.current = session.id;
    setBusyAttemptId(session.id);
    setErrorMsg(null);

    const saved = session.filters;
    // Fallback if a legacy custom_practice row lacks saved filters: discard it so user can start cleanly
    if (!saved) {
      busyAttemptRef.current = null;
      await handleDiscard(session.id);
      return;
    }

    try {
      const res = await fetch("/api/prep/custom-practice/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examCode: saved.examCode,
          stage: saved.stage,
          years: saved.years,
          subjects: saved.subjects,
          requestedCount: saved.requestedCount,
          language: session.language,
          replaceAttemptId: session.id,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        attemptId?: string;
        error?: { message?: string };
      } | null;

      if (!res.ok || !data?.attemptId) {
        setErrorMsg(
          data?.error?.message ?? "Could not restart that custom session."
        );
        return;
      }

      router.push(`/prep/attempts/${data.attemptId}`);
    } catch {
      setErrorMsg("Network error while restarting session.");
    } finally {
      busyAttemptRef.current = null;
      setBusyAttemptId(null);
    }
  }

  async function handleStart(options?: { autoDiscardOldest?: boolean }) {
    if (countValidationError || startingRef.current || starting) return;

    if (atSessionCap && !options?.autoDiscardOldest) {
      setCapPromptOpen(true);
      return;
    }

    startingRef.current = true;
    setStarting(true);
    setErrorMsg(null);

    const activeYears = selectedYears.filter((y) => availableYears.includes(y));
    const activeSubjects = selectedSubjects.filter((s) =>
      subjectStats.some((st) => st.subject === s)
    );

    try {
      const res = await fetch("/api/prep/custom-practice/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examCode: selectedGroup?.examCode ?? null,
          stage: selectedGroup?.stage ?? null,
          years: activeYears,
          subjects: activeSubjects,
          requestedCount: parsedRequestedCount,
          language,
          autoDiscardOldest: options?.autoDiscardOldest === true,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        attemptId?: string;
        error?: {
          code?: string;
          message?: string;
          details?: { activeAttempts?: ActiveCustomAttemptSummary[] };
        };
      } | null;

      if (res.status === 409 && data?.error?.code === "CONFLICT_ACTIVE_ATTEMPT") {
        if (Array.isArray(data.error.details?.activeAttempts)) {
          setActiveAttempts(data.error.details.activeAttempts);
        }
        setCapPromptOpen(true);
        startingRef.current = false;
        setStarting(false);
        return;
      }

      if (!res.ok || !data?.attemptId) {
        setErrorMsg(
          data?.error?.message ?? "Could not start custom practice session."
        );
        startingRef.current = false;
        setStarting(false);
        return;
      }

      router.push(`/prep/attempts/${data.attemptId}`);
    } catch {
      setErrorMsg("Network error starting custom practice session.");
      startingRef.current = false;
      setStarting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Header Band */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800 ring-1 ring-indigo-200/80">
              Practice Mode Only • Untimed
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200/80">
              Unseen-First Sampling
            </span>
          </div>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Custom PYQ Practice Builder
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Build targeted practice drills across verified MPSC years and
            subjects with instant answer feedback and automatic Mistake Notebook
            tracking.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link
            href="/prep/previous-papers"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
          >
            Official Papers
          </Link>
          <Link
            href="/prep/mistakes"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
          >
            Mistake Notebook
          </Link>
        </div>
      </section>

      {/* Active Unfinished Custom Sessions Banner */}
      {activeAttempts.length > 0 && (
        <section
          aria-label="Unfinished custom practice sessions"
          className={`mt-5 rounded-2xl border p-4 sm:p-5 ${
            atSessionCap
              ? "border-amber-300 bg-amber-50/70"
              : "border-slate-200 bg-white shadow-xs"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Unfinished Custom Sessions ({activeAttempts.length} /{" "}
                {initialMeta.maxActiveAttempts})
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                {atSessionCap
                  ? "You have reached the 4-session active limit. Resume, restart, or discard a session below—or discard the oldest automatically when starting a new one."
                  : "Resume where you left off, restart with fresh questions, or discard old drafts."}
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {activeAttempts.map((session, index) => (
              <div
                key={session.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {index === 0 && atSessionCap && (
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                        Oldest
                      </span>
                    )}
                    <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                      {session.title}
                    </p>
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-slate-500">
                    Answered {session.answeredCount} / {session.totalQuestions}{" "}
                    • {session.language === "mr" ? "मराठी" : "EN"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/prep/attempts/${session.id}`}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Resume
                  </Link>
                  <button
                    type="button"
                    disabled={busyAttemptId === session.id}
                    onClick={() => void handleRestartAttempt(session)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    {busyAttemptId === session.id ? "Working..." : "Restart"}
                  </button>
                  <button
                    type="button"
                    disabled={busyAttemptId === session.id}
                    onClick={() => void handleDiscard(session.id)}
                    className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                  >
                    Discard
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
        >
          {errorMsg}
        </div>
      )}

      {/* Main Builder Workspace */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        {/* Left: Filter Controls */}
        <section className="min-w-0 space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          {/* 1. Exam Group & Stage */}
          <div>
            <label
              htmlFor="custom-exam-group"
              className="block text-xs font-bold uppercase tracking-wide text-slate-500"
            >
              1. Exam Group &amp; Stage
            </label>
            <select
              id="custom-exam-group"
              value={selectedGroupKey}
              onChange={(e) => setSelectedGroupKey(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900"
            >
              <option value="all">All Published Exam Groups &amp; Stages</option>
              {initialMeta.examGroups.map((g) => {
                const key = `${g.examCode}::${g.stage}`;
                const groupLabel = getExamGroupLabel(g.examCode).en;
                const stageLabel = getStageLabel(g.stage).en;
                return (
                  <option key={key} value={key}>
                    {groupLabel} — {stageLabel}
                  </option>
                );
              })}
            </select>
          </div>

          {/* 2. Years Multi-Select */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                2. Exam Years ({selectedYears.length === 0 ? "All" : selectedYears.length})
              </span>
              {selectedYears.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedYears([])}
                  className="text-xs font-semibold text-amber-700 hover:text-amber-800"
                >
                  Select All Years
                </button>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedYears([])}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selectedYears.length === 0
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                All Years
              </button>
              {availableYears.map((year) => {
                const active = selectedYears.includes(year);
                return (
                  <button
                    key={year}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleYear(year)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-amber-600 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {year}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Subjects Multi-Select */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                3. Subjects ({selectedSubjects.length === 0 ? "All" : selectedSubjects.length})
              </span>
              {selectedSubjects.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedSubjects([])}
                  className="text-xs font-semibold text-amber-700 hover:text-amber-800"
                >
                  Select All Subjects
                </button>
              )}
            </div>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {subjectStats.map((st) => {
                const active = selectedSubjects.includes(st.subject);
                return (
                  <button
                    key={st.subject}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleSubject(st.subject)}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-all ${
                      active
                        ? "border-amber-500 bg-amber-50/70 font-bold text-slate-950 ring-1 ring-amber-500"
                        : "border-slate-200 bg-slate-50/50 font-semibold text-slate-700 hover:border-slate-300 hover:bg-white"
                    }`}
                  >
                    <span className="truncate">{st.subject}</span>
                    <span className="shrink-0 text-[11px] font-medium text-slate-500">
                      {st.eligibleCount} Qs ({st.unseenCount} new)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Question Count & Language */}
          <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="custom-question-count"
                className="block text-xs font-bold uppercase tracking-wide text-slate-500"
              >
                4. Question Count (1–{initialMeta.maxQuestionsPerSession})
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {COUNT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRequestedCountInput(String(preset))}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      parsedRequestedCount === preset
                        ? "bg-slate-900 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                id="custom-question-count"
                type="number"
                min={1}
                max={initialMeta.maxQuestionsPerSession}
                value={requestedCountInput}
                onChange={(e) => setRequestedCountInput(e.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-900"
              />
            </div>

            <div>
              <span className="block text-xs font-bold uppercase tracking-wide text-slate-500">
                5. Default Language
              </span>
              <div className="mt-2 inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setLanguage("mr")}
                  className={`rounded-lg px-4 py-2 transition-colors ${
                    language === "mr"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  मराठी (Default)
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage("en")}
                  className={`rounded-lg px-4 py-2 transition-colors ${
                    language === "en"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  English
                </button>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                You can still switch Marathi / English on any question during
                practice.
              </p>
            </div>
          </div>
        </section>

        {/* Right: Live Pool & Water-Filling Allocation Summary */}
        <aside className="min-w-0 space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">
              Live Question Pool &amp; Split
            </h2>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] font-semibold text-slate-500">
                  Eligible Pool
                </p>
                <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                  {totalEligible}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-3">
                <p className="text-[11px] font-semibold text-emerald-800">
                  Unseen First
                </p>
                <p className="mt-0.5 text-xl font-extrabold text-emerald-900">
                  {totalUnseen}
                </p>
              </div>
            </div>

            {countValidationError && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
              >
                {countValidationError}
              </div>
            )}

            {allocationPreview.ok && allocationPreview.data && (
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>Per-Subject Breakdown</span>
                  <span>{allocationPreview.data.totalAllocated} Qs</span>
                </div>

                {allocationPreview.data.hasShortfallSpillover && (
                  <p className="mt-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-900">
                    Equal split adjusted: capped subjects used all available
                    questions and remaining quota spilled evenly to other
                    subjects.
                  </p>
                )}

                <ul className="mt-2.5 max-h-60 space-y-1.5 overflow-y-auto pr-1 text-xs">
                  {allocationPreview.data.perSubject.map((item) => (
                    <li
                      key={item.subject}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-1.5"
                    >
                      <span className="min-w-0 truncate font-medium text-slate-800">
                        {item.subject}
                        {item.isCapped && (
                          <span className="ml-1 text-[10px] font-bold text-amber-700">
                            (max)
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 font-bold text-slate-900">
                        {item.allocated}{" "}
                        <span className="font-normal text-slate-400">
                          / {item.available}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <button
              type="button"
              disabled={Boolean(countValidationError) || starting}
              onClick={() => void handleStart()}
              className="mt-5 w-full rounded-xl bg-[#FF6B00] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {starting
                ? "Creating Practice Set..."
                : atSessionCap
                  ? "Review 4 Active Sessions & Start"
                  : `Start Practice (${Number.isInteger(parsedRequestedCount) ? parsedRequestedCount : 0} Qs)`}
            </button>

            <p className="mt-2.5 text-center text-[11px] text-slate-500">
              Cancelled questions are excluded automatically. Snapshot locks at
              start.
            </p>
          </div>
        </aside>
      </div>

      {/* Transparent 4-Session Cap Modal */}
      {capPromptOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-cap-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3
              id="custom-cap-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              4 Unfinished Custom Sessions Active
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
              We keep up to <strong>4 unfinished Custom Practice sessions</strong>{" "}
              at a time. You can <strong>Resume</strong>,{" "}
              <strong>Restart</strong> (reset fresh), or{" "}
              <strong>Discard</strong> any session below—or automatically discard
              your oldest session to start this new one.
            </p>

            <div className="mt-4 space-y-2">
              {activeAttempts.map((session, idx) => (
                <div
                  key={session.id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {idx === 0 ? "[Oldest] " : ""}
                      {session.title}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Answered {session.answeredCount}/{session.totalQuestions}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-1.5">
                    <LockedLink
                      href={`/prep/attempts/${session.id}`}
                      pendingLabel="Resuming..."
                      className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      Resume
                    </LockedLink>
                    <button
                      type="button"
                      disabled={busyAttemptId === session.id}
                      onClick={() => void handleRestartAttempt(session)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                    >
                      Restart
                    </button>
                    <button
                      type="button"
                      disabled={busyAttemptId === session.id}
                      onClick={() => void handleDiscard(session.id)}
                      className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700"
                    >
                      Discard
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {oldestActiveAttempt && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                Starting a new session now will discard{" "}
                <strong>&ldquo;{oldestActiveAttempt.title}&rdquo;</strong> and
                keep your latest 4 sessions.
              </div>
            )}

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={starting}
                onClick={() => setCapPromptOpen(false)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={starting || Boolean(countValidationError)}
                onClick={() => void handleStart({ autoDiscardOldest: true })}
                className="rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#e56000] disabled:opacity-50"
              >
                {starting ? "Starting..." : "Discard Oldest & Start New"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
