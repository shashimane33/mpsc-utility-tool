"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LockedLink } from "@/components/LockedLink";
import type { AttemptMode } from "@/features/prep/repositories/attemptRepository";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface PaperLaunchActionsProps {
  examId: string;
  canonicalPath: string;
  isAuthenticated?: boolean;
  isFeatureEnabled: boolean;
  activeExamAttemptId?: string | null;
  activePracticeAttemptId?: string | null;
}

export function PaperLaunchActions({
  examId,
  canonicalPath,
  isAuthenticated: isAuthenticatedProp,
  isFeatureEnabled,
  activeExamAttemptId: activeExamAttemptIdProp = null,
  activePracticeAttemptId: activePracticeAttemptIdProp = null,
}: PaperLaunchActionsProps) {
  const router = useRouter();
  const shouldHydrateClientAuth = isAuthenticatedProp === undefined;
  const [checkingSession, setCheckingSession] = useState(
    shouldHydrateClientAuth && isFeatureEnabled
  );
  const [clientAuth, setClientAuth] = useState<{
    isAuthenticated: boolean;
    activeExamAttemptId: string | null;
    activePracticeAttemptId: string | null;
  }>({
    isAuthenticated: isAuthenticatedProp ?? false,
    activeExamAttemptId: activeExamAttemptIdProp,
    activePracticeAttemptId: activePracticeAttemptIdProp,
  });
  const [loadingMode, setLoadingMode] = useState<AttemptMode | null>(null);
  const [confirmRestartMode, setConfirmRestartMode] =
    useState<AttemptMode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const launchingRef = useRef(false);

  useEffect(() => {
    if (!shouldHydrateClientAuth || !isFeatureEnabled) return;
    let active = true;

    async function hydrateSession() {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        if (active) setCheckingSession(false);
        return;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));

      if (!active) return;
      if (!user) {
        setClientAuth({
          isAuthenticated: false,
          activeExamAttemptId: null,
          activePracticeAttemptId: null,
        });
        setCheckingSession(false);
        return;
      }

      try {
        const res = await fetch(
          `/api/prep/attempts?examId=${encodeURIComponent(examId)}`,
          { cache: "no-store" }
        );
        if (res.ok && active) {
          const data = (await res.json()) as {
            activeExamAttemptId?: string | null;
            activePracticeAttemptId?: string | null;
          };
          setClientAuth({
            isAuthenticated: true,
            activeExamAttemptId: data.activeExamAttemptId ?? null,
            activePracticeAttemptId: data.activePracticeAttemptId ?? null,
          });
          setCheckingSession(false);
          return;
        }
      } catch {
        // Fall back to authenticated without resume IDs
      }

      if (active) {
        setClientAuth({
          isAuthenticated: true,
          activeExamAttemptId: null,
          activePracticeAttemptId: null,
        });
        setCheckingSession(false);
      }
    }

    void hydrateSession();
    return () => {
      active = false;
    };
  }, [examId, isFeatureEnabled, shouldHydrateClientAuth]);

  const isAuthenticated =
    isAuthenticatedProp !== undefined
      ? isAuthenticatedProp
      : clientAuth.isAuthenticated;
  const activeExamAttemptId =
    isAuthenticatedProp !== undefined
      ? activeExamAttemptIdProp
      : clientAuth.activeExamAttemptId;
  const activePracticeAttemptId =
    isAuthenticatedProp !== undefined
      ? activePracticeAttemptIdProp
      : clientAuth.activePracticeAttemptId;

  if (!isFeatureEnabled) {
    return (
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
        Previous Year Paper attempts are temporarily paused for maintenance.
      </div>
    );
  }

  if (checkingSession) {
    return (
      <div className="mt-6 border-t border-slate-100 pt-6">
        <div className="h-11 w-56 animate-pulse rounded-xl bg-slate-100" />
      </div>
    );
  }

  if (!isAuthenticated) {
    const loginHref = `/auth/login?next=${encodeURIComponent(canonicalPath)}`;

    return (
      <div className="mt-6 border-t border-slate-100 pt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            href={loginHref}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000]"
          >
            <span>Sign in to Start Exam Mode</span>
            <span aria-hidden="true">→</span>
          </Link>
          <Link
            href={loginHref}
            className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
          >
            Sign in for Practice Mode
          </Link>
        </div>
        <p className="mt-2.5 text-xs text-slate-500">
          Free account required to save timed attempts, negative-marking scores,
          and Mistake Notebook history.
        </p>
      </div>
    );
  }

  async function launchAttempt(mode: AttemptMode, discardExisting: boolean) {
    if (launchingRef.current) return;
    launchingRef.current = true;
    setError(null);
    setLoadingMode(mode);

    try {
      const res = await fetch("/api/prep/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examId, mode, discardExisting }),
      });

      const data = (await res.json().catch(() => null)) as {
        attemptId?: string;
        error?: { message?: string };
      } | null;

      if (!res.ok || !data?.attemptId) {
        setError(
          data?.error?.message ?? "Could not start this attempt. Please retry."
        );
        launchingRef.current = false;
        setLoadingMode(null);
        return;
      }

      setConfirmRestartMode(null);
      router.push(`/prep/attempts/${data.attemptId}`);
    } catch {
      setError("Network error while starting attempt. Check your connection.");
      launchingRef.current = false;
      setLoadingMode(null);
    }
  }

  return (
    <div className="mt-6 border-t border-slate-100 pt-6">
      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Exam Mode Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900">
                Exam Mode
              </span>
              {activeExamAttemptId && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                  In Progress
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Timed CBT simulation with 5-state palette, pause/resume, and
              official negative marking on submit.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {activeExamAttemptId ? (
              <>
                <LockedLink
                  href={`/prep/attempts/${activeExamAttemptId}`}
                  pendingLabel="Resuming..."
                  className="inline-flex flex-1 items-center justify-center rounded-xl bg-[#FF6B00] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000]"
                >
                  Resume Exam →
                </LockedLink>
                <button
                  type="button"
                  disabled={loadingMode !== null}
                  onClick={() => setConfirmRestartMode("exam")}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
                >
                  Start Over
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={loadingMode !== null}
                onClick={() => launchAttempt("exam", false)}
                className="inline-flex w-full items-center justify-center rounded-xl bg-[#FF6B00] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000] disabled:opacity-60"
              >
                {loadingMode === "exam"
                  ? "Starting Exam..."
                  : "Start Exam Mode →"}
              </button>
            )}
          </div>
        </div>

        {/* Practice Mode Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900">
                Practice Mode
              </span>
              {activePracticeAttemptId && (
                <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800">
                  In Progress
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Untimed study flow with instant per-question answer check and
              final score summary.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {activePracticeAttemptId ? (
              <>
                <LockedLink
                  href={`/prep/attempts/${activePracticeAttemptId}`}
                  pendingLabel="Resuming..."
                  className="inline-flex flex-1 items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  Resume Practice →
                </LockedLink>
                <button
                  type="button"
                  disabled={loadingMode !== null}
                  onClick={() => setConfirmRestartMode("practice")}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
                >
                  Start Over
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={loadingMode !== null}
                onClick={() => launchAttempt("practice", false)}
                className="inline-flex w-full items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
              >
                {loadingMode === "practice"
                  ? "Starting Practice..."
                  : "Start Practice Mode"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Start-Over Confirmation Modal */}
      {confirmRestartMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="start-over-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3
              id="start-over-title"
              className="text-lg font-bold text-slate-900"
            >
              Discard unfinished{" "}
              {confirmRestartMode === "exam" ? "Exam" : "Practice"} attempt?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Starting over will mark your current unfinished{" "}
              {confirmRestartMode === "exam" ? "Exam Mode" : "Practice Mode"}{" "}
              attempt as discarded and create a fresh attempt from Question 1.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={loadingMode !== null}
                onClick={() => setConfirmRestartMode(null)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loadingMode !== null}
                onClick={() => launchAttempt(confirmRestartMode, true)}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {loadingMode === confirmRestartMode
                  ? "Starting Fresh..."
                  : "Discard & Start Fresh"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
