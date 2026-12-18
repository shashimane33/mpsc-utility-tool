"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  AnswerUpsertInput,
  AttemptLanguage,
} from "@/features/prep/repositories/attemptRepository";
import type {
  SerializedAttemptPayload,
  SerializedAttemptQuestion,
} from "@/features/prep/server/attemptSerializer";
import { summarizePalette } from "@/features/prep/domain/attemptState";
import {
  clearPendingAnswers,
  loadPendingAnswers,
  mergePendingIntoQuestions,
  pruneAcknowledgedPending,
  savePendingAnswers,
  type PendingAnswerMap,
} from "@/features/prep/lib/attemptSync";
import { QuestionCard } from "./QuestionCard";
import { QuestionPalette } from "./QuestionPalette";
import { ExamTimer, formatClock } from "./ExamTimer";
import {
  AUTO_PAUSE_GRACE_MS,
  clearAutoPauseState,
  loadAutoPauseState,
  saveAutoPauseState,
} from "@/features/prep/lib/attemptSync";

interface AttemptRunnerProps {
  initialPayload: SerializedAttemptPayload;
}

type SyncState = "saved" | "saving" | "offline" | "error";

export function AttemptRunner({ initialPayload }: AttemptRunnerProps) {
  const router = useRouter();
  const attemptId = initialPayload.attempt.id;
  const mode = initialPayload.attempt.mode;
  const examTitle =
    typeof initialPayload.attempt.configSnapshot?.exam_title === "string"
      ? initialPayload.attempt.configSnapshot.exam_title
      : "MPSC Previous Year Paper";

  const [questions, setQuestions] = useState<SerializedAttemptQuestion[]>(
    initialPayload.questions
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [language, setLanguage] = useState<AttemptLanguage>(
    initialPayload.attempt.language
  );
  const [status, setStatus] = useState(initialPayload.attempt.status);
  const [deadlineAt, setDeadlineAt] = useState<string | null>(
    initialPayload.attempt.deadlineAt
  );
  const [baseRemainingSeconds, setBaseRemainingSeconds] = useState<
    number | null
  >(initialPayload.attempt.remainingSeconds);
  const [timeUp, setTimeUp] = useState(
    () =>
      mode === "exam" &&
      initialPayload.attempt.remainingSeconds !== null &&
      initialPayload.attempt.remainingSeconds <= 0
  );
  const [autoPaused, setAutoPaused] = useState(false);
  const [autoPausedRemaining, setAutoPausedRemaining] = useState<number | null>(
    null
  );
  const [resumingAutoPause, setResumingAutoPause] = useState(false);
  const [togglingPause, setTogglingPause] = useState(false);
  const [syncState, setSyncState] = useState<SyncState>("saved");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [submitFailed, setSubmitFailed] = useState(false);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveActionPending, setLeaveActionPending] = useState<
    "pause" | "discard" | null
  >(null);
  const [leaveError, setLeaveError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkingPractice, setCheckingPractice] = useState(false);
  const [bookmarkPendingId, setBookmarkPendingId] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const pendingRef = useRef<PendingAnswerMap>({});
  const inFlightFlushRef = useRef<Promise<boolean> | null>(null);
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const languageRef = useRef<AttemptLanguage>(language);
  const flushPendingRef = useRef<() => Promise<boolean>>(async () => true);
  const remainingSecondsRef = useRef<number | null>(
    initialPayload.attempt.remainingSeconds
  );
  const statusRef = useRef(status);
  const autoPausedRef = useRef(autoPaused);
  const submittingRef = useRef(false);
  const pauseLockRef = useRef(false);
  const leaveLockRef = useRef(false);
  const practiceCheckRef = useRef(false);
  const bookmarkLockRef = useRef(false);
  const autoResumeLockRef = useRef(false);
  const bypassLeaveGuardRef = useRef(false);
  const historyGuardPushedRef = useRef(false);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    autoPausedRef.current = autoPaused;
  }, [autoPaused]);

  const isPaused = status === "paused";
  const isTimeUp = mode === "exam" && timeUp;

  const flushPending = useCallback(async (): Promise<boolean> => {
    if (flushTimerRef.current) {
      clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }

    if (inFlightFlushRef.current) {
      await inFlightFlushRef.current;
    }

    const entries = Object.values(pendingRef.current);
    if (entries.length === 0) {
      setSyncState("saved");
      return true;
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setSyncState("offline");
      return false;
    }

    const run = (async (): Promise<"flushed" | "more" | "failed"> => {
      setSyncState("saving");
      try {
        const res = await fetch(`/api/prep/attempts/${attemptId}/answers`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            language: languageRef.current,
            answers: entries,
          }),
        });

        if (!res.ok) {
          setSyncState("error");
          return "failed";
        }

        pendingRef.current = pruneAcknowledgedPending(
          pendingRef.current,
          entries
        );
        savePendingAnswers(attemptId, pendingRef.current);

        if (Object.keys(pendingRef.current).length === 0) {
          setSyncState("saved");
          return "flushed";
        }
        return "more";
      } catch {
        setSyncState("offline");
        return "failed";
      } finally {
        inFlightFlushRef.current = null;
      }
    })();

    inFlightFlushRef.current = run.then((status) => status !== "failed");
    const result = await run;

    if (result === "more") {
      return flushPendingRef.current();
    }
    return result === "flushed";
  }, [attemptId]);

  useEffect(() => {
    flushPendingRef.current = flushPending;
  }, [flushPending]);

  const scheduleFlush = useCallback(
    (delayMs = 2500) => {
      if (flushTimerRef.current) {
        clearTimeout(flushTimerRef.current);
      }
      flushTimerRef.current = setTimeout(() => {
        void flushPending();
      }, delayMs);
    },
    [flushPending]
  );

  // Recover any un-ACKed localStorage answers & auto-pause state on mount/reload
  useEffect(() => {
    const timer = setTimeout(() => {
      const saved = loadPendingAnswers(attemptId);
      if (Object.keys(saved).length > 0) {
        const merged = mergePendingIntoQuestions(initialPayload.questions, saved);
        setQuestions(merged.questions);
        pendingRef.current = merged.remainingPending;
        savePendingAnswers(attemptId, merged.remainingPending);

        if (Object.keys(merged.remainingPending).length > 0) {
          void flushPending();
        }
      }

      if (initialPayload.attempt.status === "in_progress") {
        const savedPause = loadAutoPauseState(attemptId);
        if (savedPause) {
          const exceededGrace =
            savedPause.hiddenAt !== null &&
            Date.now() - savedPause.hiddenAt > AUTO_PAUSE_GRACE_MS;
          if (savedPause.autoPaused || exceededGrace) {
            const serverRem = initialPayload.attempt.remainingSeconds;
            const rawFrozen = savedPause.frozenRemainingSeconds;
            const frozen =
              mode === "exam"
                ? rawFrozen !== null && serverRem !== null
                  ? Math.min(rawFrozen, serverRem)
                  : (rawFrozen ?? serverRem ?? 0)
                : null;
            saveAutoPauseState(attemptId, {
              hiddenAt: null,
              autoPaused: true,
              frozenRemainingSeconds: frozen,
            });
            setAutoPausedRemaining(frozen);
            setAutoPaused(true);
          } else if (savedPause.hiddenAt !== null) {
            clearAutoPauseState(attemptId);
          }
        }
      } else {
        clearAutoPauseState(attemptId);
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [
    attemptId,
    initialPayload.attempt.remainingSeconds,
    initialPayload.attempt.status,
    initialPayload.questions,
    flushPending,
    mode,
  ]);

  // 5-second grace-window auto-pause + best-effort keepalive flush on tab switch
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (
          statusRef.current !== "in_progress" ||
          autoPausedRef.current ||
          submittingRef.current ||
          bypassLeaveGuardRef.current
        ) {
          return;
        }

        const hiddenAt = Date.now();
        const capturedRemaining =
          mode === "exam" ? remainingSecondsRef.current : null;
        saveAutoPauseState(attemptId, {
          hiddenAt,
          autoPaused: false,
          frozenRemainingSeconds: capturedRemaining,
        });

        const entries = Object.values(pendingRef.current);
        if (
          entries.length > 0 &&
          (typeof navigator === "undefined" || navigator.onLine)
        ) {
          void fetch(`/api/prep/attempts/${attemptId}/answers`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              language: languageRef.current,
              answers: entries,
            }),
            keepalive: true,
          })
            .then((res) => {
              if (res.ok) {
                pendingRef.current = pruneAcknowledgedPending(
                  pendingRef.current,
                  entries
                );
                savePendingAnswers(attemptId, pendingRef.current);
              }
            })
            .catch(() => {
              // Offline/aborted; localStorage keeps dirty entries safely
            });
        }
        return;
      }

      if (statusRef.current !== "in_progress" || autoPausedRef.current) {
        return;
      }
      const savedPause = loadAutoPauseState(attemptId);
      if (!savedPause || savedPause.hiddenAt === null) {
        return;
      }

      const awayMs = Date.now() - savedPause.hiddenAt;
      if (awayMs <= AUTO_PAUSE_GRACE_MS) {
        clearAutoPauseState(attemptId);
        return;
      }

      const frozen =
        mode === "exam"
          ? (savedPause.frozenRemainingSeconds ??
            remainingSecondsRef.current ??
            0)
          : null;
      saveAutoPauseState(attemptId, {
        hiddenAt: null,
        autoPaused: true,
        frozenRemainingSeconds: frozen,
      });
      setAutoPausedRemaining(frozen);
      setAutoPaused(true);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [attemptId, mode]);

  // Auto-flush on reconnect
  useEffect(() => {
    const handleOnline = () => {
      void flushPending();
    };
    const handleOffline = () => {
      if (Object.keys(pendingRef.current).length > 0) {
        setSyncState("offline");
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [flushPending]);

  const handleSubmit = useCallback(
    async (autoSubmitted: boolean) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      setSubmitFailed(false);
      setBannerError(null);

      // Always flush dirty local answers before scoring on the server
      const flushed = await flushPending();
      if (!flushed && Object.keys(pendingRef.current).length > 0) {
        setSubmitFailed(true);
        setSubmitModalOpen(false);
        setBannerError(
          "Weak connection — your answers are safely saved on this device. Tap Retry Submit."
        );
        submittingRef.current = false;
        setSubmitting(false);
        return;
      }

      try {
        const res = await fetch(`/api/prep/attempts/${attemptId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ autoSubmitted }),
        });

        if (!res.ok) {
          setSubmitFailed(true);
          setSubmitModalOpen(false);
          setBannerError(
            "Weak connection — your answers are safely saved on this device. Tap Retry Submit."
          );
          submittingRef.current = false;
          setSubmitting(false);
          return;
        }

        clearPendingAnswers(attemptId);
        clearAutoPauseState(attemptId);
        bypassLeaveGuardRef.current = true;
        router.replace(`/prep/attempts/${attemptId}/result`);
      } catch {
        setSubmitFailed(true);
        setSubmitModalOpen(false);
        setBannerError(
          "Weak connection — your answers are safely saved on this device. Tap Retry Submit."
        );
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [attemptId, flushPending, router]
  );

  const handleTimeUp = useCallback(() => {
    setTimeUp(true);
    void handleSubmit(true);
  }, [handleSubmit]);

  // Guard tab close / refresh and browser Back navigation while attempt is live
  useEffect(() => {
    if (status !== "in_progress") return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (bypassLeaveGuardRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };

    if (!historyGuardPushedRef.current) {
      historyGuardPushedRef.current = true;
      window.history.pushState(null, "", window.location.href);
    }

    const handlePopState = () => {
      if (bypassLeaveGuardRef.current) return;
      window.history.pushState(null, "", window.location.href);
      setLeaveError(null);
      setLeaveModalOpen(true);
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [status]);

  const mutateQuestion = useCallback(
    (
      index: number,
      updater: (q: SerializedAttemptQuestion) => SerializedAttemptQuestion,
      options?: { piggybackOnly?: boolean }
    ) => {
      setQuestions((prev) => {
        const target = prev[index];
        if (!target) return prev;
        const updated = updater(target);
        const nextRev = target.clientRevision + 1;
        const finalQ: SerializedAttemptQuestion = {
          ...updated,
          isVisited: true,
          clientRevision: nextRev,
        };

        const payload: AnswerUpsertInput = {
          attemptQuestionId: finalQ.attemptQuestionId,
          selectedOption: finalQ.selectedOption,
          isVisited: true,
          isMarkedForReview: finalQ.isMarkedForReview,
          isPracticeSubmitted: finalQ.isPracticeSubmitted,
          clientRevision: nextRev,
        };

        pendingRef.current[finalQ.attemptQuestionId] = payload;
        savePendingAnswers(attemptId, pendingRef.current);

        if (!options?.piggybackOnly) {
          if (Object.keys(pendingRef.current).length >= 5) {
            if (flushTimerRef.current) {
              clearTimeout(flushTimerRef.current);
              flushTimerRef.current = null;
            }
            setTimeout(() => {
              void flushPendingRef.current();
            }, 0);
          } else {
            scheduleFlush(2500);
          }
        }

        const nextList = [...prev];
        nextList[index] = finalQ;
        return nextList;
      });
    },
    [attemptId, scheduleFlush]
  );

  const navigateTo = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0 || nextIndex >= questions.length) return;
      setCurrentIndex(nextIndex);
      setPaletteOpen(false);

      if (!questions[nextIndex].isVisited) {
        mutateQuestion(nextIndex, (q) => ({ ...q, isVisited: true }), {
          piggybackOnly: true,
        });
      }
    },
    [questions, mutateQuestion]
  );

  async function handleTogglePause() {
    if (pauseLockRef.current) return;
    pauseLockRef.current = true;
    setTogglingPause(true);
    setBannerError(null);
    const action = isPaused ? "resume" : "pause";
    if (action === "pause") {
      await flushPending();
    }

    try {
      const res = await fetch(`/api/prep/attempts/${attemptId}/pause`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      if (!res.ok) {
        setBannerError(`Could not ${action} exam right now.`);
        return;
      }

      const data = (await res.json()) as {
        status: "in_progress" | "paused";
        remainingSeconds: number | null;
        deadlineAt: string | null;
      };
      setStatus(data.status);
      setDeadlineAt(data.deadlineAt);
      setBaseRemainingSeconds(data.remainingSeconds);
      remainingSecondsRef.current = data.remainingSeconds;
      if (data.status === "in_progress") {
        clearAutoPauseState(attemptId);
        setAutoPaused(false);
        setAutoPausedRemaining(null);
      }
    } catch {
      setBannerError("Network error while updating pause state.");
    } finally {
      pauseLockRef.current = false;
      setTogglingPause(false);
    }
  }

  async function handleResumeFromAutoPause() {
    if (autoResumeLockRef.current) return;
    autoResumeLockRef.current = true;
    setResumingAutoPause(true);
    setBannerError(null);

    if (mode !== "exam") {
      clearAutoPauseState(attemptId);
      setAutoPaused(false);
      setAutoPausedRemaining(null);
      autoResumeLockRef.current = false;
      setResumingAutoPause(false);
      return;
    }

    const clientRem =
      autoPausedRemaining ?? remainingSecondsRef.current ?? baseRemainingSeconds ?? 0;

    try {
      const res = await fetch(`/api/prep/attempts/${attemptId}/pause`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "resume",
          remainingSeconds: clientRem,
        }),
      });

      if (!res.ok) {
        setBannerError("Could not resume test. Please retry.");
        return;
      }

      const data = (await res.json()) as {
        status: "in_progress" | "paused";
        remainingSeconds: number | null;
        deadlineAt: string | null;
      };
      setStatus(data.status);
      setDeadlineAt(data.deadlineAt);
      setBaseRemainingSeconds(data.remainingSeconds);
      remainingSecondsRef.current = data.remainingSeconds;
      clearAutoPauseState(attemptId);
      setAutoPausedRemaining(null);
      setAutoPaused(false);
    } catch {
      setBannerError("Network error while resuming test. Please retry.");
    } finally {
      autoResumeLockRef.current = false;
      setResumingAutoPause(false);
    }
  }

  async function handlePauseAndExit() {
    if (leaveLockRef.current) return;
    leaveLockRef.current = true;
    setLeaveActionPending("pause");
    setLeaveError(null);

    const flushed = await flushPending();
    if (!flushed && Object.keys(pendingRef.current).length > 0) {
      setLeaveError(
        "You appear to be offline. Could not sync your latest answers before pausing."
      );
      leaveLockRef.current = false;
      setLeaveActionPending(null);
      return;
    }

    try {
      if (status === "in_progress") {
        const res = await fetch(`/api/prep/attempts/${attemptId}/pause`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "pause",
            ...(mode === "exam" && autoPaused && autoPausedRemaining !== null
              ? { remainingSeconds: autoPausedRemaining }
              : {}),
          }),
        });
        if (!res.ok) {
          setLeaveError("Could not pause and save progress. Please retry.");
          leaveLockRef.current = false;
          setLeaveActionPending(null);
          return;
        }
      }
      clearPendingAnswers(attemptId);
      clearAutoPauseState(attemptId);
      bypassLeaveGuardRef.current = true;
      router.push("/prep/my-preparation");
    } catch {
      setLeaveError("Network error while pausing attempt. Please retry.");
      leaveLockRef.current = false;
      setLeaveActionPending(null);
    }
  }

  async function handleDiscardAndExit() {
    if (leaveLockRef.current) return;
    leaveLockRef.current = true;
    setLeaveActionPending("discard");
    setLeaveError(null);

    try {
      const res = await fetch(`/api/prep/attempts/${attemptId}/discard`, {
        method: "POST",
      });
      if (!res.ok) {
        setLeaveError("Could not discard attempt right now. Please retry.");
        leaveLockRef.current = false;
        setLeaveActionPending(null);
        return;
      }
      clearPendingAnswers(attemptId);
      clearAutoPauseState(attemptId);
      bypassLeaveGuardRef.current = true;
      router.push("/prep");
    } catch {
      setLeaveError("Network error while discarding attempt. Please retry.");
      leaveLockRef.current = false;
      setLeaveActionPending(null);
    }
  }

  async function handlePracticeCheck() {
    if (practiceCheckRef.current) return;
    const q = questions[currentIndex];
    if (!q || q.selectedOption === null) return;

    practiceCheckRef.current = true;
    setCheckingPractice(true);
    setBannerError(null);

    try {
      const nextRev = q.clientRevision + 1;
      const res = await fetch(`/api/prep/attempts/${attemptId}/practice-check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptQuestionId: q.attemptQuestionId,
          selectedOption: q.selectedOption,
          clientRevision: nextRev,
        }),
      });

      if (!res.ok) {
        setBannerError("Could not check answer. Please retry.");
        return;
      }

      const data = (await res.json()) as {
        correctOption: number | null;
        explanationMar?: string | null;
        explanationEn?: string | null;
        explanationImageUrl?: string | null;
        explanationImageAlt?: string | null;
      };

      pendingRef.current = pruneAcknowledgedPending(pendingRef.current, [
        {
          attemptQuestionId: q.attemptQuestionId,
          selectedOption: q.selectedOption,
          isVisited: true,
          isMarkedForReview: false,
          isPracticeSubmitted: true,
          clientRevision: nextRev,
        },
      ]);
      savePendingAnswers(attemptId, pendingRef.current);
      if (Object.keys(pendingRef.current).length === 0) {
        if (flushTimerRef.current) {
          clearTimeout(flushTimerRef.current);
          flushTimerRef.current = null;
        }
        setSyncState("saved");
      }

      setQuestions((prev) => {
        const next = [...prev];
        next[currentIndex] = {
          ...prev[currentIndex],
          correctOption: data.correctOption,
          explanationMar: data.explanationMar ?? null,
          explanationEn: data.explanationEn ?? null,
          explanationImageUrl: data.explanationImageUrl ?? null,
          explanationImageAlt: data.explanationImageAlt ?? null,
          isPracticeSubmitted: true,
          clientRevision: nextRev,
        };
        return next;
      });
    } catch {
      setBannerError("Network error while checking answer.");
    } finally {
      practiceCheckRef.current = false;
      setCheckingPractice(false);
    }
  }

  async function handleToggleBookmark() {
    if (bookmarkLockRef.current) return;
    const q = questions[currentIndex];
    if (!q || mode !== "practice") return;

    bookmarkLockRef.current = true;
    const targetId = q.sourceQuestionId;
    const nextBookmarked = !q.isBookmarked;
    setBookmarkPendingId(targetId);
    setBannerError(null);

    setQuestions((prev) =>
      prev.map((item) =>
        item.sourceQuestionId === targetId
          ? { ...item, isBookmarked: nextBookmarked }
          : item
      )
    );

    try {
      const res = await fetch("/api/prep/bookmarks", {
        method: nextBookmarked ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: targetId }),
      });
      if (!res.ok) {
        throw new Error("BOOKMARK_FAILED");
      }
    } catch {
      // Revert optimistic state on failure
      setQuestions((prev) =>
        prev.map((item) =>
          item.sourceQuestionId === targetId
            ? { ...item, isBookmarked: !nextBookmarked }
            : item
        )
      );
      setBannerError("Could not update bookmark right now.");
    } finally {
      bookmarkLockRef.current = false;
      setBookmarkPendingId(null);
    }
  }

  const currentQuestion = questions[currentIndex];
  const paletteSummary = summarizePalette(
    questions.map((q) => ({
      isVisited: q.isVisited,
      selectedOption: q.selectedOption,
      isMarkedForReview: q.isMarkedForReview,
    }))
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-24 lg:pb-8">
      {/* Sticky Top Exam Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">
              {examTitle}
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-500">
              <span>
                {mode === "exam" ? "Exam Mode" : "Practice Mode"} • Q.
                {currentIndex + 1}/{questions.length}
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  syncState === "saved"
                    ? "bg-emerald-50 text-emerald-700"
                    : syncState === "saving"
                      ? "bg-amber-50 text-amber-800"
                      : "bg-rose-50 text-rose-700"
                }`}
              >
                {syncState === "saved"
                  ? "Saved"
                  : syncState === "saving"
                    ? "Saving..."
                    : "Offline — saved locally"}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {/* Language Switch */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setLanguage("mr")}
                className={`rounded-md px-1.5 py-1 transition-colors sm:px-2 ${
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
                className={`rounded-md px-1.5 py-1 transition-colors sm:px-2 ${
                  language === "en"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                EN
              </button>
            </div>

            {/* Timer + Pause (Exam Mode) */}
            {mode === "exam" && baseRemainingSeconds !== null && (
              <>
                <ExamTimer
                  status={status}
                  deadlineAt={deadlineAt}
                  initialRemainingSeconds={baseRemainingSeconds}
                  autoPaused={autoPaused}
                  frozenRemainingSeconds={autoPausedRemaining}
                  remainingRef={remainingSecondsRef}
                  onTimeUp={handleTimeUp}
                />
                <button
                  type="button"
                  disabled={togglingPause}
                  onClick={handleTogglePause}
                  className="hidden rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 sm:inline-flex"
                >
                  {togglingPause ? "..." : isPaused ? "Resume" : "Pause"}
                </button>
              </>
            )}

            {/* Mobile Palette Trigger */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 sm:px-2.5 sm:text-xs lg:hidden"
            >
              Palette
            </button>

            {/* Exit Test Guard Trigger */}
            <button
              type="button"
              disabled={submitting || leaveActionPending !== null}
              onClick={() => {
                setLeaveError(null);
                setLeaveModalOpen(true);
              }}
              className="whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 sm:px-2.5 sm:text-xs"
            >
              Exit Test
            </button>

            {/* Primary Submit CTA */}
            <button
              type="button"
              disabled={submitting}
              onClick={() => setSubmitModalOpen(true)}
              className="rounded-lg bg-[#FF6B00] px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000] disabled:opacity-60 sm:px-4 sm:text-xs"
            >
              Submit
            </button>
          </div>
        </div>
      </header>

      {bannerError && (
        <div
          role="alert"
          className="mx-auto mt-3 max-w-7xl px-3 sm:px-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
            <span>{bannerError}</span>
            {submitFailed && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmit(false)}
                className="rounded-lg bg-[#FF6B00] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#e56000] disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Retry Submit"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Responsive Workspace */}
      <div className="mx-auto mt-4 grid max-w-7xl grid-cols-1 gap-6 px-3 sm:px-6 lg:grid-cols-[1fr_300px]">
        {/* Left: Question Area */}
        <section className="min-w-0">
          {isPaused ? (
            <div className="rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-xs">
              <h2 className="text-xl font-bold text-slate-900">Exam Paused</h2>
              <p className="mt-2 text-sm text-slate-600">
                Your timer is frozen at{" "}
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {baseRemainingSeconds !== null
                    ? formatClock(baseRemainingSeconds)
                    : "--:--"}
                </span>
                . Questions are hidden while paused.
              </p>
              <button
                type="button"
                disabled={togglingPause}
                onClick={handleTogglePause}
                className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#FF6B00] px-6 py-3 text-sm font-semibold text-white hover:bg-[#e56000] disabled:opacity-60"
              >
                {togglingPause ? "Resuming..." : "Resume Exam"}
              </button>
            </div>
          ) : (
            currentQuestion && (
              <QuestionCard
                question={currentQuestion}
                language={language}
                mode={mode}
                disabled={isTimeUp || submitting || autoPaused}
                checkingPractice={checkingPractice}
                bookmarkPending={
                  bookmarkPendingId === currentQuestion.sourceQuestionId
                }
                onSelectOption={(opt) =>
                  mutateQuestion(currentIndex, (q) => ({
                    ...q,
                    selectedOption: opt,
                  }))
                }
                onCheckPractice={handlePracticeCheck}
                onToggleBookmark={
                  mode === "practice" ? handleToggleBookmark : undefined
                }
              />
            )
          )}

          {/* Desktop Action Bar */}
          {!isPaused && currentQuestion && (
            <div className="mt-4 hidden items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs lg:flex">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => navigateTo(currentIndex - 1)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  disabled={
                    currentQuestion.selectedOption === null ||
                    (mode === "practice" && currentQuestion.isPracticeSubmitted)
                  }
                  onClick={() =>
                    mutateQuestion(currentIndex, (q) => ({
                      ...q,
                      selectedOption: null,
                    }))
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Clear Response
                </button>
                <button
                  type="button"
                  onClick={() =>
                    mutateQuestion(currentIndex, (q) => ({
                      ...q,
                      isMarkedForReview: !q.isMarkedForReview,
                    }))
                  }
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    currentQuestion.isMarkedForReview
                      ? "border-violet-600 bg-violet-600 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {currentQuestion.isMarkedForReview
                    ? "Unmark Review"
                    : "Mark for Review"}
                </button>
              </div>

              <button
                type="button"
                disabled={currentIndex === questions.length - 1}
                onClick={() => navigateTo(currentIndex + 1)}
                className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
              >
                Save &amp; Next →
              </button>
            </div>
          )}
        </section>

        {/* Right: Desktop 5-State Palette Sidebar */}
        <aside className="hidden min-h-0 lg:block">
          <div className="sticky top-20 flex max-h-[calc(100vh-6rem)] min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <h2 className="mb-3 shrink-0 text-xs font-bold uppercase tracking-wide text-slate-500">
              Question Palette
            </h2>
            <QuestionPalette
              questions={questions}
              currentIndex={currentIndex}
              onSelectIndex={navigateTo}
            />
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Bar */}
      {!isPaused && currentQuestion && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur-xs lg:hidden">
          <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => navigateTo(currentIndex - 1)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={() =>
                mutateQuestion(currentIndex, (q) => ({
                  ...q,
                  isMarkedForReview: !q.isMarkedForReview,
                }))
              }
              className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                currentQuestion.isMarkedForReview
                  ? "border-violet-600 bg-violet-600 text-white"
                  : "border-slate-300 bg-white text-slate-700"
              }`}
            >
              {currentQuestion.isMarkedForReview ? "Marked" : "Review"}
            </button>
            {mode === "exam" && (
              <button
                type="button"
                disabled={togglingPause}
                onClick={handleTogglePause}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-60"
              >
                {togglingPause ? "..." : "Pause"}
              </button>
            )}
            <button
              type="button"
              disabled={currentIndex === questions.length - 1}
              onClick={() => navigateTo(currentIndex + 1)}
              className="flex-1 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        </div>
      )}

      {/* Mobile Palette Slide-Over Drawer */}
      {paletteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Question palette drawer"
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 lg:hidden"
        >
          <div className="flex h-full min-h-0 w-80 max-w-[85vw] flex-col bg-white p-4 shadow-xl">
            <div className="mb-3 flex shrink-0 items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                Question Palette
              </h2>
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600"
              >
                Close
              </button>
            </div>
            <div
              data-testid="mobile-palette-body"
              className="min-h-0 max-h-[60vh] flex-1 overflow-y-auto overscroll-contain"
            >
              <QuestionPalette
                questions={questions}
                currentIndex={currentIndex}
                onSelectIndex={navigateTo}
              />
            </div>
          </div>
        </div>
      )}

      {/* Auto-Pause Overlay Modal (solid dark scrim, zero heavy blur for 60fps mobile) */}
      {autoPaused && status === "in_progress" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="auto-pause-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-[#FF6B00]">
              <svg
                aria-hidden="true"
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            </div>

            <h2
              id="auto-pause-title"
              className="mt-4 text-xl font-bold text-slate-900"
            >
              Test Paused
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              You were away for a moment. Your timer and answers are safely
              saved.
            </p>

            <div className="mt-4 inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 font-mono text-xs font-semibold text-slate-800 tabular-nums">
              {mode === "exam"
                ? `${formatClock(
                    autoPausedRemaining ??
                      baseRemainingSeconds ??
                      0
                  )} remaining • Q ${currentIndex + 1} of ${questions.length}`
                : `Q ${currentIndex + 1} of ${questions.length}`}
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                disabled={resumingAutoPause || leaveActionPending !== null}
                onClick={() => void handleResumeFromAutoPause()}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000] disabled:opacity-60"
              >
                {resumingAutoPause ? (
                  <>
                    <svg
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin motion-reduce:animate-none"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                      />
                    </svg>
                    <span>Resuming...</span>
                  </>
                ) : (
                  "Resume Test"
                )}
              </button>
              <button
                type="button"
                disabled={resumingAutoPause || leaveActionPending !== null}
                onClick={() => void handlePauseAndExit()}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
              >
                {leaveActionPending === "pause"
                  ? "Saving Progress..."
                  : "Save & Exit"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leave Live Exam Modal */}
      {leaveModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-attempt-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3
              id="leave-attempt-title"
              className="text-lg font-bold text-slate-900"
            >
              Leave Live Exam?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Pause and save your progress to resume later from My Preparation,
              or discard this attempt permanently.
            </p>

            {leaveError && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
              >
                {leaveError}
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                disabled={leaveActionPending !== null}
                onClick={() => void handlePauseAndExit()}
                className="w-full rounded-xl bg-[#FF6B00] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000] disabled:opacity-60"
              >
                {leaveActionPending === "pause"
                  ? "Saving Progress..."
                  : "Pause & Save Progress"}
              </button>
              <button
                type="button"
                disabled={leaveActionPending !== null}
                onClick={() => void handleDiscardAndExit()}
                className="w-full rounded-xl border border-rose-300 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-60"
              >
                {leaveActionPending === "discard"
                  ? "Discarding Attempt..."
                  : "Discard Attempt"}
              </button>
              <button
                type="button"
                disabled={leaveActionPending !== null}
                onClick={() => setLeaveModalOpen(false)}
                className="mt-1 w-full rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:text-slate-900 disabled:opacity-60"
              >
                Continue Test
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {submitModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-attempt-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3
              id="submit-attempt-title"
              className="text-lg font-bold text-slate-900"
            >
              Submit {mode === "exam" ? "Exam" : "Practice"} Attempt?
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs font-medium text-slate-700">
              <div>
                Answered:{" "}
                <strong className="text-emerald-700">
                  {paletteSummary.answered + paletteSummary.answered_and_marked}
                </strong>
              </div>
              <div>
                Not Answered:{" "}
                <strong className="text-rose-700">
                  {paletteSummary.not_answered}
                </strong>
              </div>
              <div>
                Marked for Review:{" "}
                <strong className="text-violet-700">
                  {paletteSummary.marked_for_review +
                    paletteSummary.answered_and_marked}
                </strong>
              </div>
              <div>
                Not Visited:{" "}
                <strong className="text-slate-900">
                  {paletteSummary.not_visited}
                </strong>
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setSubmitModalOpen(false)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Continue Solving
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmit(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#e56000] disabled:opacity-60"
              >
                {submitting
                  ? "Submitting..."
                  : submitFailed
                    ? "Retry Submit"
                    : "Confirm & Submit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}