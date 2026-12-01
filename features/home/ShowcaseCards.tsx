"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const INITIAL_CLOCK_SECONDS = 58 * 60 + 42; // 00:58:42

interface AccuracyMetric {
  label: string;
  pct: number;
  valueText: string;
  textColor: string;
  barColor: string;
}

const ACCURACY_METRICS: AccuracyMetric[] = [
  {
    label: "Polity",
    pct: 82,
    valueText: "82%",
    textColor: "text-emerald-700",
    barColor: "bg-emerald-500",
  },
  {
    label: "Geography",
    pct: 64,
    valueText: "64%",
    textColor: "text-amber-700",
    barColor: "bg-amber-500",
  },
  {
    label: "History",
    pct: 44,
    valueText: "44% Weak",
    textColor: "text-rose-700",
    barColor: "bg-rose-500",
  },
];

const PALETTE_DOTS = [
  { num: 1, label: "Answered", dotClass: "bg-emerald-500 text-white" },
  {
    num: 2,
    label: "Answered & Marked",
    dotClass: "bg-violet-600 text-white ring-2 ring-emerald-400",
  },
  {
    num: 3,
    label: "Current Question",
    dotClass: "bg-[#FF6B00] text-white",
    isActive: true,
  },
  { num: 4, label: "Marked for Review", dotClass: "bg-violet-500 text-white" },
  { num: 5, label: "Unvisited", dotClass: "bg-slate-200 text-slate-600" },
] as const;

function formatClock(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, "0")).join(":");
}

/**
 * Triggers `true` once when the referenced element enters the viewport
 * (threshold: 0.25) and disconnects immediately to prevent scroll jitter.
 */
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
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  return revealed;
}

export function ShowcaseCards() {
  const gridRef = useRef<HTMLDivElement>(null);
  const revealed = useRevealOnce(gridRef);

  const [clockSeconds, setClockSeconds] = useState(INITIAL_CLOCK_SECONDS);
  const [clockPaused, setClockPaused] = useState(false);
  const [mistakeTab, setMistakeTab] = useState<"incorrect" | "unattempted">(
    "incorrect"
  );
  const [card03Hovered, setCard03Hovered] = useState(false);

  useEffect(() => {
    if (!revealed || clockPaused) return;
    const intervalId = window.setInterval(() => {
      setClockSeconds((prev) => (prev > 1 ? prev - 1 : INITIAL_CLOCK_SECONDS));
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [revealed, clockPaused]);

  const showImproved = card03Hovered || mistakeTab === "unattempted";

  return (
    <div ref={gridRef} className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-6">
      {/* 01 Bilingual PYQ Engine */}
      <Link
        href="/prep"
        onMouseEnter={() => setClockPaused(true)}
        onMouseLeave={() => setClockPaused(false)}
        className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#EA580C] via-[#DC4A06] to-[#9A3412] p-6 text-white shadow-xl transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
      >
        <div>
          <div className="flex items-center justify-between">
            <span className="font-mono text-2xl font-black text-orange-100/90">
              01
            </span>
            <span className="text-xs font-bold text-orange-100/80 transition-transform group-hover:translate-x-0.5">
              Open Papers →
            </span>
          </div>
          <h3 className="mt-2 text-xl font-black tracking-tight">
            Bilingual PYQ Engine
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed font-medium text-orange-100 sm:text-sm">
            Simulate timed Exam Mode with strict key hiding, or switch instant
            Marathi / English in Practice Mode.
          </p>
        </div>

        <div className="mt-5 rounded-2xl bg-white p-4 text-slate-900 shadow-lg">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span>Timed Exam Mode</span>
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-900">
              MR / EN
            </span>
          </div>
          <div
            data-testid="showcase-timer"
            aria-label={`Exam timer preview ${formatClock(clockSeconds)}`}
            className="mt-2 text-center font-mono text-2xl font-black tracking-tight text-slate-950 tabular-nums"
          >
            {formatClock(clockSeconds)}
          </div>

          {/* 5-state palette dot preview */}
          <div
            className="mt-2.5 flex items-center justify-center gap-2"
            aria-hidden="true"
          >
            {PALETTE_DOTS.map((dot) => {
              const pulse =
                "isActive" in dot && dot.isActive && revealed && !clockPaused;
              return (
                <span
                  key={dot.num}
                  title={dot.label}
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold transition-transform ${
                    dot.dotClass
                  } ${
                    pulse
                      ? "scale-110 ring-2 ring-orange-300 animate-pulse motion-reduce:animate-none"
                      : ""
                  }`}
                >
                  {dot.num}
                </span>
              );
            })}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2.5 text-[10px] font-bold text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Answered
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-violet-500" />
              Marked
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-slate-300" />
              Unvisited
            </span>
          </div>
        </div>
      </Link>

      {/* 02 Custom Practice & Analytics */}
      <Link
        href="/prep/custom-practice"
        className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#4F46E5] p-6 text-white shadow-xl transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-200"
      >
        <div>
          <div className="flex items-center justify-between">
            <span className="font-mono text-2xl font-black text-white/80">
              02
            </span>
            <span className="text-xs font-bold text-indigo-100/85 transition-transform group-hover:translate-x-0.5">
              Build Drill →
            </span>
          </div>
          <h3 className="mt-2 text-xl font-black tracking-tight">
            Custom Practice &amp; Analytics
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed font-medium text-white/90 sm:text-sm">
            Build balanced multi-year subject drills and spot weak topics across
            every official paper you solve.
          </p>
        </div>

        <div className="mt-5 space-y-2.5 rounded-2xl bg-white p-4 text-slate-900 shadow-lg">
          {ACCURACY_METRICS.map((metric) => (
            <div key={metric.label}>
              <div className="flex justify-between text-[11px] font-bold">
                <span>{metric.label}</span>
                <span className={`tabular-nums ${metric.textColor}`}>
                  {metric.valueText}
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  data-testid={`accuracy-bar-${metric.label.toLowerCase()}`}
                  role="progressbar"
                  aria-label={`${metric.label} accuracy`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={metric.pct}
                  className={`h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none ${metric.barColor}`}
                  style={{ width: revealed ? `${metric.pct}%` : "0%" }}
                />
              </div>
            </div>
          ))}
        </div>
      </Link>

      {/* 03 Mistake Notebook */}
      <article
        onMouseEnter={() => setCard03Hovered(true)}
        onMouseLeave={() => setCard03Hovered(false)}
        className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#10B981] p-6 text-white shadow-xl transition-transform duration-200 hover:-translate-y-1"
      >
        <Link
          href="/prep/mistakes"
          className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-2xl font-black text-white/85">
              03
            </span>
            <span className="text-xs font-bold text-emerald-50/90 transition-transform group-hover:translate-x-0.5">
              Open Notebook →
            </span>
          </div>
          <h3 className="mt-2 text-xl font-black tracking-tight">
            Mistake Notebook
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed font-medium text-white/95 sm:text-sm">
            Every incorrect and skipped PYQ is tracked automatically so you
            re-practice until mastered.
          </p>
        </Link>

        <div className="mt-5 space-y-2.5 rounded-2xl bg-white p-4 text-slate-900 shadow-lg">
          <div
            role="group"
            aria-label="Mistake category preview"
            className="flex gap-1.5 text-[11px] font-bold"
          >
            <button
              type="button"
              aria-pressed={mistakeTab === "incorrect"}
              onClick={() => setMistakeTab("incorrect")}
              className={`flex-1 cursor-pointer rounded-lg px-2.5 py-1.5 text-center transition-colors ${
                mistakeTab === "incorrect"
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Incorrect
            </button>
            <button
              type="button"
              aria-pressed={mistakeTab === "unattempted"}
              onClick={() => setMistakeTab("unattempted")}
              className={`flex-1 cursor-pointer rounded-lg px-2.5 py-1.5 text-center transition-colors ${
                mistakeTab === "unattempted"
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Unattempted
            </button>
          </div>

          <div
            data-testid="mistake-preview-row"
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold"
          >
            <span className="truncate text-slate-700">
              {mistakeTab === "incorrect"
                ? "Polity • Art. 356 PYQ"
                : "History • 1858 Act PYQ"}
            </span>
            <span className="ml-2 shrink-0 font-mono text-[10px] font-extrabold text-slate-500 tabular-nums">
              {mistakeTab === "incorrect" ? "2× wrong" : "Skipped"}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold">
            <span
              className={`rounded-full px-2 py-0.5 transition-all duration-300 motion-reduce:transition-none ${
                showImproved
                  ? "bg-rose-50 text-rose-500 line-through opacity-75"
                  : "bg-rose-100 text-rose-800 ring-1 ring-rose-300/80"
              }`}
            >
              Needs Practice
            </span>
            <span
              aria-hidden="true"
              className={`transition-transform duration-300 motion-reduce:transition-none ${
                showImproved ? "translate-x-0.5 text-emerald-600" : "text-slate-400"
              }`}
            >
              →
            </span>
            <span
              className={`rounded-full px-2 py-0.5 transition-all duration-300 motion-reduce:transition-none ${
                showImproved
                  ? "scale-105 bg-emerald-500 text-white shadow-xs"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              Improved
            </span>
          </div>
        </div>
      </article>
    </div>
  );
}
