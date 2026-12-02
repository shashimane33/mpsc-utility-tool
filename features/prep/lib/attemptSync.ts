import type { AnswerUpsertInput } from "@/features/prep/repositories/attemptRepository";
import type { SerializedAttemptQuestion } from "@/features/prep/server/attemptSerializer";

const STORAGE_PREFIX = "mpsc_prep_pending_v1:";
const AUTOPAUSE_PREFIX = "mpsc_prep_autopause_v1:";

export const AUTO_PAUSE_GRACE_MS = 5_000;

export interface PersistedAutoPauseState {
  hiddenAt: number | null;
  autoPaused: boolean;
  frozenRemainingSeconds: number | null;
}

export type PendingAnswerMap = Record<string, AnswerUpsertInput>;

export function getAutoPauseStorageKey(attemptId: string): string {
  return `${AUTOPAUSE_PREFIX}${attemptId}`;
}

export function loadAutoPauseState(
  attemptId: string
): PersistedAutoPauseState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getAutoPauseStorageKey(attemptId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedAutoPauseState>;
    if (!parsed || typeof parsed !== "object") return null;
    return {
      hiddenAt:
        typeof parsed.hiddenAt === "number" && Number.isFinite(parsed.hiddenAt)
          ? parsed.hiddenAt
          : null,
      autoPaused: Boolean(parsed.autoPaused),
      frozenRemainingSeconds:
        typeof parsed.frozenRemainingSeconds === "number" &&
        Number.isFinite(parsed.frozenRemainingSeconds)
          ? Math.max(0, Math.floor(parsed.frozenRemainingSeconds))
          : null,
    };
  } catch {
    return null;
  }
}

export function saveAutoPauseState(
  attemptId: string,
  state: PersistedAutoPauseState
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      getAutoPauseStorageKey(attemptId),
      JSON.stringify(state)
    );
  } catch {
    // Ignore storage errors
  }
}

export function clearAutoPauseState(attemptId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(getAutoPauseStorageKey(attemptId));
  } catch {
    // Ignore
  }
}

export function getPendingStorageKey(attemptId: string): string {
  return `${STORAGE_PREFIX}${attemptId}`;
}

export function loadPendingAnswers(attemptId: string): PendingAnswerMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(getPendingStorageKey(attemptId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as PendingAnswerMap;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function savePendingAnswers(
  attemptId: string,
  pending: PendingAnswerMap
): void {
  if (typeof window === "undefined") return;
  try {
    const keys = Object.keys(pending);
    if (keys.length === 0) {
      window.localStorage.removeItem(getPendingStorageKey(attemptId));
      return;
    }
    window.localStorage.setItem(
      getPendingStorageKey(attemptId),
      JSON.stringify(pending)
    );
  } catch {
    // Ignore quota/private-mode storage errors; in-memory queue still retries
  }
}

export function clearPendingAnswers(attemptId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(getPendingStorageKey(attemptId));
  } catch {
    // Ignore
  }
}

/**
 * Merges un-acknowledged local answers onto server-loaded questions.
 * Only applies a local entry if its clientRevision is strictly newer than
 * what D1 already persisted.
 */
export function mergePendingIntoQuestions(
  serverQuestions: SerializedAttemptQuestion[],
  pending: PendingAnswerMap
): {
  questions: SerializedAttemptQuestion[];
  remainingPending: PendingAnswerMap;
} {
  const remainingPending: PendingAnswerMap = {};

  const questions = serverQuestions.map((q) => {
    const local = pending[q.attemptQuestionId];
    if (!local || local.clientRevision <= q.clientRevision) {
      return q;
    }

    remainingPending[q.attemptQuestionId] = local;
    return {
      ...q,
      selectedOption: local.selectedOption,
      isVisited: q.isVisited || local.isVisited,
      isMarkedForReview: local.isMarkedForReview,
      isPracticeSubmitted:
        q.isPracticeSubmitted || Boolean(local.isPracticeSubmitted),
      clientRevision: local.clientRevision,
    };
  });

  return { questions, remainingPending };
}

/**
 * Removes only the entries whose clientRevision was acknowledged by the server.
 * If the user clicked again while a PATCH was in flight, the newer revision stays dirty.
 */
export function pruneAcknowledgedPending(
  current: PendingAnswerMap,
  sent: AnswerUpsertInput[]
): PendingAnswerMap {
  const next: PendingAnswerMap = { ...current };
  for (const item of sent) {
    const latest = next[item.attemptQuestionId];
    if (latest && latest.clientRevision <= item.clientRevision) {
      delete next[item.attemptQuestionId];
    }
  }
  return next;
}