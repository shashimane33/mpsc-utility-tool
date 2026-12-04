"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Layers, Sparkles } from "lucide-react";
import type {
  CustomPracticePoolCell,
  PublicCustomPracticeMetadata,
  PublicCustomPracticePoolCell,
} from "@/features/prep/repositories/customPracticeRepository";
import {
  buildCustomPracticeHref,
  CUSTOM_COUNT_PRESETS,
} from "@/features/prep/domain/customPracticeFilters";
import { useCustomPracticeFilters } from "@/features/prep/hooks/useCustomPracticeFilters";
import { getExamGroupLabel, getStageLabel } from "@/features/prep/domain/slugs";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface HomeCustomDrillBuilderProps {
  initialPublicMeta: PublicCustomPracticeMetadata;
}

function useRevealOnce(ref: React.RefObject<HTMLElement | null>): boolean {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      const frame = requestAnimationFrame(() => setRevealed(true));
      return () => cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  return revealed;
}

function useAnimatedNumber(
  target: number,
  durationMs = 260
): { displayValue: number; isTweening: boolean } {
  const [displayValue, setDisplayValue] = useState(target);
  const [isTweening, setIsTweening] = useState(false);
  const currentRef = useRef(target);

  useEffect(() => {
    const startValue = currentRef.current;
    if (startValue === target) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || typeof requestAnimationFrame === "undefined") {
      const frame = requestAnimationFrame(() => {
        currentRef.current = target;
        setDisplayValue(target);
        setIsTweening(false);
      });
      return () => cancelAnimationFrame(frame);
    }

    let frameId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextValue = Math.round(startValue + (target - startValue) * eased);
      currentRef.current = nextValue;
      setDisplayValue(nextValue);
      setIsTweening(progress < 1);
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, durationMs]);

  return { displayValue, isTweening };
}

export function HomeCustomDrillBuilder({
  initialPublicMeta,
}: HomeCustomDrillBuilderProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const revealed = useRevealOnce(sectionRef);

  const [isSignedIn, setIsSignedIn] = useState(false);
  const [cells, setCells] = useState<
    Array<PublicCustomPracticePoolCell | CustomPracticePoolCell>
  >(initialPublicMeta.cells);

  useEffect(() => {
    let active = true;

    async function hydrateUserUnseenCounts() {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) return;

      const {
        data: { user },
      } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));

      if (!active || !user) return;
      setIsSignedIn(true);

      try {
        const res = await fetch("/api/prep/custom-practice/meta", {
          cache: "no-store",
        });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          cells?: CustomPracticePoolCell[];
        };
        if (active && Array.isArray(data.cells) && data.cells.length > 0) {
          setCells(data.cells);
        }
      } catch {
        // Keep public pool counts if personal unseen fetch fails
      }
    }

    void hydrateUserUnseenCounts();
    return () => {
      active = false;
    };
  }, []);

  const availableGroupKeys = useMemo(
    () => initialPublicMeta.examGroups.map((g) => `${g.examCode}::${g.stage}`),
    [initialPublicMeta.examGroups]
  );

  const defaultGroupKey = availableGroupKeys.includes("group_c::prelims")
    ? "group_c::prelims"
    : "all";

  const {
    selectedGroupKey,
    setSelectedGroupKey,
    requestedCountInput,
    setRequestedCountInput,
    language,
    setLanguage,
    toggleYear,
    toggleSubject,
    selectAllYears,
    selectAllSubjects,
    availableYears,
    activeYears,
    subjectStats,
    activeSubjects,
    totalEligible,
    parsedRequestedCount,
    countValidationError,
  } = useCustomPracticeFilters({
    cells,
    availableSubjects: initialPublicMeta.subjects,
    availableGroupKeys,
    maxQuestionsPerSession: initialPublicMeta.maxQuestionsPerSession,
    initialFilters: {
      groupKey: defaultGroupKey,
    },
  });

  const { displayValue: animatedEligible, isTweening } =
    useAnimatedNumber(totalEligible);

  const hasPoolData = cells.length > 0;
  const isActionDisabled = hasPoolData && Boolean(countValidationError);

  const builderTargetHref = useMemo(() => {
    const validCount =
      Number.isInteger(parsedRequestedCount) && parsedRequestedCount >= 1
        ? parsedRequestedCount
        : 20;

    return buildCustomPracticeHref({
      groupKey: selectedGroupKey,
      years: activeYears,
      subjects: activeSubjects,
      count: validCount,
      language,
    });
  }, [
    selectedGroupKey,
    activeYears,
    activeSubjects,
    parsedRequestedCount,
    language,
  ]);

  return (
    <section
      ref={sectionRef}
      data-testid="home-custom-drill-section"
      aria-labelledby="home-custom-drill-heading"
      className="bg-blueprint-light relative overflow-hidden border-b border-slate-200 py-7 lg:py-8"
    >
      {/* Subtle warm ambient radial accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(255, 107, 0, 0.06), transparent 45%)",
        }}
      />

      <div
        className={`relative mx-auto max-w-6xl px-4 transition-all duration-500 ease-out motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none sm:px-6 lg:px-8 ${
          revealed ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}
      >
        {/* Compact Section Header */}
        <div className="mx-auto max-w-2xl text-center">
          <h2
            id="home-custom-drill-heading"
            className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl"
          >
            Build Your Custom PYQ Drill
          </h2>
          <p className="font-devanagari mt-1 text-xs font-semibold text-slate-600 sm:text-sm">
            आवडते विषय आणि वर्ष निवडून सराव करा
          </p>
        </div>

        {/* Compact Elevated White Builder Card */}
        <div className="mt-4 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xl shadow-slate-900/5 sm:p-5">
          <div className="space-y-3.5">
            {/* Row 1: Exam Group & Stage + Exam Years */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-4">
                <label
                  htmlFor="home-custom-exam-group"
                  className="block text-[11px] font-bold tracking-wide text-slate-500 uppercase"
                >
                  1. Exam Group &amp; Stage
                </label>
                <select
                  id="home-custom-exam-group"
                  value={selectedGroupKey}
                  onChange={(e) => setSelectedGroupKey(e.target.value)}
                  className="mt-1.5 min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition-colors focus:border-[#FF6B00] focus:outline-none sm:text-sm"
                >
                  {initialPublicMeta.examGroups.length === 0 && (
                    <option value="all">Combined Group C — Prelims</option>
                  )}
                  {initialPublicMeta.examGroups.map((g) => {
                    const key = `${g.examCode}::${g.stage}`;
                    const groupLabel = getExamGroupLabel(g.examCode).en;
                    const stageLabel = getStageLabel(g.stage).en;
                    return (
                      <option key={key} value={key}>
                        {groupLabel} — {stageLabel}
                      </option>
                    );
                  })}
                  {initialPublicMeta.examGroups.length > 0 && (
                    <option value="all">
                      All Published Exam Groups &amp; Stages
                    </option>
                  )}
                </select>
              </div>

              <div className="lg:col-span-8">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                    2. Exam Years ({activeYears.length === 0 ? "All" : activeYears.length})
                  </span>
                  <button
                    type="button"
                    onClick={selectAllYears}
                    className="cursor-pointer text-xs font-semibold text-[#EA580C] transition-colors hover:text-[#FF6B00]"
                  >
                    Select All Years
                  </button>
                </div>

                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    aria-pressed={activeYears.length === 0}
                    onClick={selectAllYears}
                    className={`min-h-[36px] cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition-all duration-150 active:scale-95 motion-reduce:transform-none ${
                      activeYears.length === 0
                        ? "bg-[#FF6B00] text-white shadow-xs shadow-orange-500/25"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    All Years
                  </button>
                  {availableYears.map((year) => {
                    const active = activeYears.includes(year);
                    return (
                      <button
                        key={year}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleYear(year)}
                        className={`min-h-[36px] cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold tabular-nums transition-all duration-150 active:scale-95 motion-reduce:transform-none ${
                          active
                            ? "bg-[#FF6B00] text-white shadow-xs shadow-orange-500/25"
                            : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        {year}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Row 2: Subjects */}
            <div className="border-t border-slate-100 pt-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                  3. Subjects ({activeSubjects.length === 0 ? "All" : activeSubjects.length})
                </span>
                <button
                  type="button"
                  onClick={selectAllSubjects}
                  className="cursor-pointer text-xs font-semibold text-[#EA580C] transition-colors hover:text-[#FF6B00]"
                >
                  Select All Subjects
                </button>
              </div>

              {subjectStats.length === 0 ? (
                <p className="mt-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-500">
                  Published subject counts load automatically from the live
                  question bank.
                </p>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {subjectStats.map((st) => {
                    const active = activeSubjects.includes(st.subject);
                    return (
                      <button
                        key={st.subject}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleSubject(st.subject)}
                        className={`group flex min-h-[40px] cursor-pointer flex-col items-start justify-center gap-0.5 rounded-xl border px-3 py-2 text-left text-xs transition-all duration-150 active:scale-95 motion-reduce:transform-none sm:flex-row sm:items-center sm:justify-between sm:gap-2 ${
                          active
                            ? "border-orange-500 bg-orange-50/40 font-bold text-slate-950 ring-1 ring-orange-500 shadow-2xs"
                            : "border-slate-200 bg-slate-50/50 font-semibold text-slate-700 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white motion-reduce:hover:translate-y-0"
                        }`}
                      >
                        <span className="flex w-full min-w-0 items-center gap-1.5 sm:w-auto">
                          {active && (
                            <Check
                              aria-hidden="true"
                              className="h-3.5 w-3.5 shrink-0 text-orange-600 transition-transform duration-150"
                            />
                          )}
                          <span className="truncate">{st.subject}</span>
                        </span>
                        <span className="shrink-0 text-[11px] font-medium text-slate-600 tabular-nums">
                          {st.eligibleCount} Qs
                          {isSignedIn && st.unseenCount !== null
                            ? ` (${st.unseenCount} new)`
                            : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Row 3: Question Count (1-100) + Default Language (No Duplicates) */}
            <div className="grid grid-cols-1 gap-3.5 border-t border-slate-100 pt-3 md:grid-cols-12 md:items-center">
              <div className="md:col-span-5">
                <label
                  htmlFor="home-custom-question-count"
                  className="block text-[11px] font-bold tracking-wide text-slate-500 uppercase"
                >
                  4. Question Count (1–{initialPublicMeta.maxQuestionsPerSession})
                </label>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {CUSTOM_COUNT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRequestedCountInput(String(preset))}
                      className={`min-h-[36px] cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold tabular-nums transition-all duration-150 active:scale-95 motion-reduce:transform-none ${
                        parsedRequestedCount === preset
                          ? "bg-slate-900 text-white shadow-2xs"
                          : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                  <input
                    id="home-custom-question-count"
                    type="number"
                    min={1}
                    max={initialPublicMeta.maxQuestionsPerSession}
                    value={requestedCountInput}
                    onChange={(e) => setRequestedCountInput(e.target.value)}
                    aria-label={`Question count between 1 and ${initialPublicMeta.maxQuestionsPerSession}`}
                    className="min-h-[36px] w-20 rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-sm font-bold text-slate-900 tabular-nums transition-colors focus:border-[#FF6B00] focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-7">
                <span className="block text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                  5. Default Language
                </span>
                <div className="mt-1.5 flex flex-wrap items-center gap-2.5 xl:flex-nowrap">
                  <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
                    <button
                      type="button"
                      aria-pressed={language === "mr"}
                      onClick={() => setLanguage("mr")}
                      className={`min-h-[34px] cursor-pointer rounded-lg px-3.5 py-1 transition-all duration-150 ${
                        language === "mr"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      मराठी (Default)
                    </button>
                    <button
                      type="button"
                      aria-pressed={language === "en"}
                      onClick={() => setLanguage("en")}
                      className={`min-h-[34px] cursor-pointer rounded-lg px-3.5 py-1 transition-all duration-150 ${
                        language === "en"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      English
                    </button>
                  </div>
                  <p className="text-[11px] leading-snug text-slate-500">
                    You can still switch Marathi / English on any question
                    during practice.
                  </p>
                </div>
              </div>
            </div>

            {hasPoolData && countValidationError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800"
              >
                {countValidationError}
              </div>
            )}

            {/* Compact Card Footer Bar */}
            <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                    isSignedIn
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  <Sparkles
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 ${
                      isSignedIn ? "text-emerald-600" : "text-slate-500"
                    }`}
                  />
                  {isSignedIn ? "Account-synced progress" : "Free to try"}
                </span>
              </div>

              <div className="flex items-center sm:justify-center">
                <span
                  data-testid="home-custom-drill-match-count"
                  aria-live="polite"
                  className={`inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50/90 px-3.5 py-1 text-xs font-extrabold text-amber-950 tabular-nums transition-all duration-200 motion-reduce:transform-none ${
                    isTweening
                      ? "scale-[1.04] ring-2 ring-orange-400/50"
                      : "scale-100 ring-0"
                  }`}
                >
                  <Layers
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 text-[#FF6B00] transition-transform duration-200 motion-reduce:transform-none ${
                      isTweening ? "rotate-12 scale-110" : "rotate-0 scale-100"
                    }`}
                  />
                  {animatedEligible} Questions matching your selection
                </span>
              </div>

              <div className="flex items-center sm:justify-end">
                {isActionDisabled ? (
                  <button
                    type="button"
                    disabled
                    className="inline-flex min-h-[42px] w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2 text-sm font-extrabold text-white opacity-50 sm:w-auto"
                  >
                    <span>Build Combined Custom Drill</span>
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </button>
                ) : (
                  <Link
                    href={builderTargetHref}
                    className="group inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2 text-sm font-extrabold text-white shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-slate-800 hover:shadow-md active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 motion-reduce:transform-none sm:w-auto"
                  >
                    <span>Build Combined Custom Drill</span>
                    <ArrowRight
                      aria-hidden="true"
                      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transform-none"
                    />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
