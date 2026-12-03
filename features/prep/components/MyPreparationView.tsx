/**
 * @file MyPreparationView.tsx
 * @description
 * Lean Tailwind dashboard UI for `/prep/my-preparation` (Step 6C).
 * Zero external charting libraries: renders subject mastery with plain Tailwind bars,
 * enforces the 10-question weak-subject guard, and provides Resume/Discard/Review links.
 */
"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp } from "lucide-react";
import { LockedLink } from "@/components/LockedLink";
import type {
  MyPreparationSummary,
  OfficialPaperProgressRow,
  PreparationAttemptItem,
  SubjectMasteryBand,
} from "@/features/prep/repositories/myPreparationRepository";
import { buildPaperPath } from "@/features/prep/domain/slugs";

interface MyPreparationViewProps {
  initialSummary: MyPreparationSummary;
}

const BAND_META: Record<
  SubjectMasteryBand,
  { label: string; badgeClass: string; barClass: string }
> = {
  weak: {
    label: "Weak",
    badgeClass: "bg-rose-100 text-rose-800",
    barClass: "bg-rose-500",
  },
  moderate: {
    label: "Moderate",
    badgeClass: "bg-amber-100 text-amber-900",
    barClass: "bg-amber-500",
  },
  strong: {
    label: "Strong",
    badgeClass: "bg-emerald-100 text-emerald-800",
    barClass: "bg-emerald-600",
  },
  insufficient_data: {
    label: "Needs more data",
    badgeClass: "bg-slate-100 text-slate-600",
    barClass: "bg-slate-400",
  },
};

const IST_PARTS_FMT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "short",
  day: "numeric",
});

const IST_TIME_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function getIstDateParts(date: Date): {
  year: string;
  month: string;
  day: string;
} {
  const parts = IST_PARTS_FMT.formatToParts(date);
  return {
    year: parts.find((p) => p.type === "year")?.value ?? "",
    month: parts.find((p) => p.type === "month")?.value ?? "",
    day: parts.find((p) => p.type === "day")?.value ?? "",
  };
}

export function formatAttemptTimestampIST(
  raw: string | null,
  nowMs = Date.now()
): string {
  if (!raw) return "";
  const iso = raw.includes("T") ? raw : `${raw.replace(" ", "T")}Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 10);

  const dParts = getIstDateParts(d);
  const nowParts = getIstDateParts(new Date(nowMs));
  const timeStr = IST_TIME_FMT.format(d);

  if (
    dParts.year === nowParts.year &&
    dParts.month === nowParts.month &&
    dParts.day === nowParts.day
  ) {
    return `Today, ${timeStr}`;
  }
  if (dParts.year === nowParts.year) {
    return `${dParts.day} ${dParts.month}, ${timeStr}`;
  }
  return `${dParts.day} ${dParts.month} ${dParts.year}, ${timeStr}`;
}

function formatDelta(delta: number): { label: string; badgeClass: string } {
  if (delta === 0) {
    return {
      label: "0 (Best)",
      badgeClass: "bg-emerald-50 text-emerald-800",
    };
  }
  const signed = delta > 0 ? `+${delta}` : `${delta}`;
  return {
    label: signed,
    badgeClass:
      delta > 0 ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900",
  };
}

function getPaperReattemptHref(row: OfficialPaperProgressRow): string {
  if (row.examSlug && row.examYear > 0) {
    return buildPaperPath(row.examCode, row.stage, row.examYear, row.examSlug);
  }
  return "/prep/previous-papers";
}

const RECENT_ATTEMPTS_COLLAPSED_LIMIT = 4;

export function MyPreparationView({ initialSummary }: MyPreparationViewProps) {
  const { overview, subjects, officialPapersProgress, recentAttempts } =
    initialSummary;
  const [activeAttempts, setActiveAttempts] = useState<
    PreparationAttemptItem[]
  >(initialSummary.activeAttempts);
  const [showAllRecent, setShowAllRecent] = useState(false);
  const [discardingId, setDiscardingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const discardingRef = useRef<string | null>(null);

  const hasMoreRecentAttempts =
    recentAttempts.length > RECENT_ATTEMPTS_COLLAPSED_LIMIT;
  const visibleRecentAttempts = showAllRecent
    ? recentAttempts
    : recentAttempts.slice(0, RECENT_ATTEMPTS_COLLAPSED_LIMIT);

  async function handleDiscard(attemptId: string) {
    if (discardingRef.current === attemptId) return;
    discardingRef.current = attemptId;
    setDiscardingId(attemptId);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/prep/attempts/${attemptId}/discard`, {
        method: "POST",
      });
      if (!res.ok) {
        setErrorMsg("Could not discard attempt. Please retry.");
        return;
      }
      setActiveAttempts((prev) => prev.filter((a) => a.id !== attemptId));
    } catch {
      setErrorMsg("Network error while discarding attempt.");
    } finally {
      discardingRef.current = null;
      setDiscardingId(null);
    }
  }

  const hasAnyActivity =
    activeAttempts.length > 0 ||
    officialPapersProgress.length > 0 ||
    recentAttempts.length > 0 ||
    overview.bookmarkCount > 0 ||
    overview.mistakesNeedsPracticeCount > 0;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Preparation
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track accuracy across official papers and custom practice, resume
            unfinished sessions, and target weak subjects.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/prep/custom-practice"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000]"
          >
            Custom Practice
          </Link>
          <Link
            href="/prep/previous-papers"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
          >
            Previous Papers
          </Link>
        </div>
      </section>

      {/* Top KPI Strip (4 compact cards) */}
      <section
        aria-label="Preparation summary KPIs"
        className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">Total Solved</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {overview.totalSolved}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {overview.totalSubmittedAttempts} submitted{" "}
            {overview.totalSubmittedAttempts === 1 ? "attempt" : "attempts"}
          </p>
        </div>

        <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4">
          <p className="text-xs font-semibold text-indigo-800">
            Overall Accuracy
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {overview.overallAccuracyPercent}%
          </p>
          <p className="mt-0.5 text-[11px] text-slate-600">
            {overview.totalCorrect} correct answers
          </p>
        </div>

        <Link
          href="/prep/bookmarks"
          className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4 transition-colors hover:border-amber-300"
        >
          <p className="text-xs font-semibold text-amber-900">Bookmarks</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {overview.bookmarkCount}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-amber-800">
            Open Bookmarks →
          </p>
        </Link>

        <Link
          href="/prep/mistakes"
          className="rounded-2xl border border-rose-200/80 bg-rose-50/40 p-4 transition-colors hover:border-rose-300"
        >
          <p className="text-xs font-semibold text-rose-800">
            Needs Practice
          </p>
          <p className="mt-1 text-2xl font-extrabold text-rose-900">
            {overview.mistakesNeedsPracticeCount}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-rose-700">
            {overview.mistakesImprovedCount} improved • Open Notebook →
          </p>
        </Link>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
        >
          {errorMsg}
        </div>
      )}

      {/* Clean Empty State */}
      {!hasAnyActivity ? (
        <section className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <h2 className="text-base font-bold text-slate-900">
            Start Your Preparation Journey
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Solve an official MPSC previous year paper or create a Custom PYQ
            Practice drill to unlock subject mastery insights.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/prep/previous-papers"
              className="rounded-xl bg-[#FF6B00] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#e56000]"
            >
              Browse Previous Year Papers
            </Link>
            <Link
              href="/prep/custom-practice"
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Build Custom Practice
            </Link>
          </div>
        </section>
      ) : (
        <div className="mt-6 space-y-6">
          {/* Continue Where You Left Off */}
          {activeAttempts.length > 0 && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5">
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                Continue Where You Left Off ({activeAttempts.length})
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                {activeAttempts.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                        {att.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {att.mode === "exam" ? "Exam Mode" : "Practice Mode"} •{" "}
                        {att.answeredCount}/{att.totalQuestions} answered •{" "}
                        {att.status === "paused" ? "Paused" : "In Progress"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <LockedLink
                        href={`/prep/attempts/${att.id}`}
                        pendingLabel="Resuming..."
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Resume
                      </LockedLink>
                      {att.attemptKind === "custom_practice" && (
                        <button
                          type="button"
                          disabled={discardingId === att.id}
                          onClick={() => void handleDiscard(att.id)}
                          className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                        >
                          Discard
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Subject Mastery Section */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                  Subject Mastery
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Requires at least 10 attempted questions before flagging a
                  subject as Weak (&lt;50%), Moderate (50–74.9%), or Strong
                  (&ge;75%).
                </p>
              </div>
            </div>

            {subjects.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">
                Submit an attempt to populate subject-wise mastery bars.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {subjects.map((sub) => {
                  const meta = BAND_META[sub.masteryBand];
                  const badgeText =
                    sub.masteryBand === "insufficient_data"
                      ? `Needs more data (${sub.attemptedCount}/10 Qs)`
                      : meta.label;

                  return (
                    <div
                      key={sub.subject}
                      className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {sub.subject}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                          >
                            {badgeText}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-xs font-semibold text-slate-700">
                            {sub.correctCount}/{sub.attemptedCount} correct (
                            {sub.accuracyPercent}%)
                          </span>
                          <Link
                            href={`/prep/custom-practice?subject=${encodeURIComponent(
                              sub.subject
                            )}`}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                          >
                            Practice
                          </Link>
                        </div>
                      </div>

                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full transition-all ${meta.barClass}`}
                          style={{
                            width: `${Math.min(Math.max(sub.accuracyPercent, 0), 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Official Papers Progress (Best vs. Latest per Paper + Mode) */}
          {officialPapersProgress.length > 0 && (
            <section
              aria-label="Official Papers Progress"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                    Official Papers Progress
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Best vs. latest scores grouped separately for Exam Mode and
                    Practice Mode.
                  </p>
                </div>
              </div>

              {/* Desktop / Tablet Table */}
              <div className="mt-3 hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-semibold">Paper</th>
                      <th className="px-2 py-2 font-semibold">Mode</th>
                      <th className="px-2 py-2 font-semibold">Attempts</th>
                      <th className="px-2 py-2 font-semibold">Best</th>
                      <th className="px-2 py-2 font-semibold">Latest</th>
                      <th className="px-2 py-2 font-semibold">Delta</th>
                      <th className="py-2 pl-2 text-right font-semibold">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {officialPapersProgress.map((row) => {
                      const delta = formatDelta(row.deltaMarks);
                      return (
                        <tr key={`${row.sourceExamId}-${row.mode}`}>
                          <td className="py-2.5 pr-3 font-semibold text-slate-900">
                            {row.examTitle}
                          </td>
                          <td className="px-2 py-2.5">
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                              {row.mode === "exam" ? "Exam" : "Practice"}
                            </span>
                          </td>
                          <td className="px-2 py-2.5">{row.attemptsCount}</td>
                          <td className="px-2 py-2.5 font-semibold text-slate-900">
                            {row.bestMarks} / {row.marksMaximum}
                          </td>
                          <td className="px-2 py-2.5 font-semibold text-slate-900">
                            {row.latestMarks} / {row.marksMaximum}
                          </td>
                          <td className="px-2 py-2.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${delta.badgeClass}`}
                            >
                              {delta.label}
                            </span>
                          </td>
                          <td className="py-2.5 pl-2 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {row.latestAttemptId && (
                                <Link
                                  href={`/prep/attempts/${row.latestAttemptId}/result`}
                                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50"
                                >
                                  Review
                                </Link>
                              )}
                              <Link
                                href={getPaperReattemptHref(row)}
                                className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                              >
                                Re-attempt
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Compact Cards */}
              <div className="mt-3 space-y-2.5 md:hidden">
                {officialPapersProgress.map((row) => {
                  const delta = formatDelta(row.deltaMarks);
                  return (
                    <div
                      key={`${row.sourceExamId}-${row.mode}-card`}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900">
                          {row.examTitle}
                        </p>
                        <span className="shrink-0 rounded-md bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          {row.mode === "exam" ? "Exam" : "Practice"} •{" "}
                          {row.attemptsCount}x
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-700">
                        <span>
                          Best:{" "}
                          <strong className="text-slate-900">
                            {row.bestMarks}/{row.marksMaximum}
                          </strong>
                        </span>
                        <span>
                          Latest:{" "}
                          <strong className="text-slate-900">
                            {row.latestMarks}/{row.marksMaximum}
                          </strong>
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-bold ${delta.badgeClass}`}
                        >
                          {delta.label}
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-center gap-2">
                        {row.latestAttemptId && (
                          <Link
                            href={`/prep/attempts/${row.latestAttemptId}/result`}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800"
                          >
                            Review
                          </Link>
                        )}
                        <Link
                          href={getPaperReattemptHref(row)}
                          className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white"
                        >
                          Re-attempt
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Recent Attempts List */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                Recent Completed Attempts
                {recentAttempts.length > 0 && (
                  <span className="ml-1.5 text-xs font-semibold text-slate-500">
                    ({visibleRecentAttempts.length} of {recentAttempts.length})
                  </span>
                )}
              </h2>
              {hasMoreRecentAttempts && (
                <button
                  type="button"
                  aria-expanded={showAllRecent}
                  aria-controls="recent-completed-attempts-list"
                  onClick={() => setShowAllRecent((prev) => !prev)}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
                >
                  <span>
                    {showAllRecent
                      ? "Show fewer"
                      : `View all (${recentAttempts.length})`}
                  </span>
                  {showAllRecent ? (
                    <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>
            {recentAttempts.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No submitted attempts yet.
              </p>
            ) : (
              <div
                id="recent-completed-attempts-list"
                className="mt-3 divide-y divide-slate-100"
              >
                {visibleRecentAttempts.map((att) => (
                  <div
                    key={att.id}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {att.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          {att.mode === "exam" ? "Exam" : "Practice"}
                        </span>
                        {att.marksObtained !== null &&
                          att.marksMaximum !== null && (
                            <span className="font-semibold text-slate-700">
                              Score: {att.marksObtained} / {att.marksMaximum}
                            </span>
                          )}
                        {att.accuracyPercent !== null && (
                          <span>Accuracy: {att.accuracyPercent}%</span>
                        )}
                        <span>{formatAttemptTimestampIST(att.submittedAt)}</span>
                      </div>
                    </div>

                    <Link
                      href={`/prep/attempts/${att.id}`}
                      className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Review
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
