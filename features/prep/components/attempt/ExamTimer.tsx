"use client";

import { memo, useEffect, useRef, useState, type MutableRefObject } from "react";
import type { AttemptStatus } from "@/features/prep/repositories/attemptRepository";

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function parseDeadlineMs(deadlineAt: string | null): number | null {
  if (!deadlineAt) return null;
  const iso = deadlineAt.includes("T")
    ? deadlineAt
    : `${deadlineAt.replace(" ", "T")}Z`;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : ms;
}

interface ExamTimerProps {
  status: AttemptStatus;
  deadlineAt: string | null;
  initialRemainingSeconds: number;
  autoPaused: boolean;
  frozenRemainingSeconds: number | null;
  remainingRef: MutableRefObject<number | null>;
  onTimeUp: () => void;
}

/**
 * Isolated 1-second exam countdown timer.
 * Anchors ticks to `deadlineAt - Date.now()` so background tab throttling
 * cannot cause drift, and avoids re-rendering the parent AttemptRunner.
 */
export const ExamTimer = memo(function ExamTimer({
  status,
  deadlineAt,
  initialRemainingSeconds,
  autoPaused,
  frozenRemainingSeconds,
  remainingRef,
  onTimeUp,
}: ExamTimerProps) {
  const rawDeadlineMs = parseDeadlineMs(deadlineAt);
  const [targetMs, setTargetMs] = useState<number>(() => {
    const fallback = Date.now() + Math.max(0, initialRemainingSeconds) * 1000;
    if (rawDeadlineMs === null) return fallback;
    const skewSec = Math.abs((rawDeadlineMs - Date.now()) / 1000 - initialRemainingSeconds);
    return skewSec <= 30 ? rawDeadlineMs : fallback;
  });
  const timeUpFiredRef = useRef(false);
  const onTimeUpRef = useRef(onTimeUp);

  useEffect(() => {
    onTimeUpRef.current = onTimeUp;
  }, [onTimeUp]);

  useEffect(() => {
    const fallback = Date.now() + Math.max(0, initialRemainingSeconds) * 1000;
    const skewSec =
      rawDeadlineMs !== null
        ? Math.abs((rawDeadlineMs - Date.now()) / 1000 - initialRemainingSeconds)
        : Infinity;
    const nextTarget =
      rawDeadlineMs !== null && skewSec <= 30 ? rawDeadlineMs : fallback;
    const syncTargetTimer = setTimeout(() => {
      setTargetMs(nextTarget);
    }, 0);
    timeUpFiredRef.current = false;
    return () => clearTimeout(syncTargetTimer);
  }, [rawDeadlineMs, initialRemainingSeconds]);

  const [displaySeconds, setDisplaySeconds] = useState<number>(() =>
    Math.max(0, initialRemainingSeconds)
  );

  useEffect(() => {
    if (autoPaused || status !== "in_progress") {
      const frozen = Math.max(
        0,
        frozenRemainingSeconds ?? remainingRef.current ?? initialRemainingSeconds
      );
      remainingRef.current = frozen;
      const syncTimer = setTimeout(() => {
        setDisplaySeconds(frozen);
      }, 0);
      return () => clearTimeout(syncTimer);
    }

    const computeRemaining = (): number => {
      return Math.max(0, Math.ceil((targetMs - Date.now()) / 1000));
    };

    const tick = () => {
      const next = computeRemaining();
      remainingRef.current = next;
      setDisplaySeconds(next);
      if (next <= 0 && !timeUpFiredRef.current) {
        timeUpFiredRef.current = true;
        onTimeUpRef.current();
      }
    };

    const immediateTimer = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);

    return () => {
      clearTimeout(immediateTimer);
      clearInterval(interval);
    };
  }, [
    autoPaused,
    status,
    targetMs,
    initialRemainingSeconds,
    frozenRemainingSeconds,
    remainingRef,
  ]);

  const effectiveDisplay =
    autoPaused && frozenRemainingSeconds !== null
      ? Math.max(0, frozenRemainingSeconds)
      : displaySeconds;

  return (
    <div
      aria-label="Time remaining"
      className={`rounded-lg border px-2 py-1.5 font-mono text-xs font-bold tabular-nums sm:px-2.5 sm:text-sm ${
        effectiveDisplay <= 300
          ? "border-rose-300 bg-rose-50 text-rose-700"
          : "border-slate-200 bg-slate-50 text-slate-900"
      }`}
    >
      {formatClock(effectiveDisplay)}
    </div>
  );
});
