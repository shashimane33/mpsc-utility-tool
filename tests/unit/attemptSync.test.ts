import { beforeEach, describe, expect, it } from "vitest";
import {
  AUTO_PAUSE_GRACE_MS,
  clearAutoPauseState,
  loadAutoPauseState,
  mergePendingIntoQuestions,
  pruneAcknowledgedPending,
  saveAutoPauseState,
  type PendingAnswerMap,
} from "@/features/prep/lib/attemptSync";
import type { SerializedAttemptQuestion } from "@/features/prep/server/attemptSerializer";

function makeQuestion(
  id: string,
  rev: number,
  selectedOption: number | null
): SerializedAttemptQuestion {
  return {
    attemptQuestionId: id,
    sourceQuestionId: "src-1",
    originalQNo: 1,
    displayOrder: 1,
    subject: "Polity",
    topic: null,
    marksPositive: 1,
    marksNegative: 0.25,
    hasImage: false,
    imageUrl: null,
    imageDescription: null,
    marathi: { question: "प्र1", options: ["अ", "ब", "क", "ड"], isImageOptions: false },
    english: { question: "Q1", options: ["A", "B", "C", "D"], isImageOptions: false },
    isCanceled: false,
    correctOption: null,
    selectedOption,
    isVisited: true,
    isMarkedForReview: false,
    isPracticeSubmitted: false,
    isBookmarked: false,
    clientRevision: rev,
  };
}

describe("attemptSync offline recovery & revision pruning", () => {
  // Verifies that if a user refreshes while offline, newer local answers in localStorage
  // are overlaid onto the server response while older/already-saved entries are ignored.
  it("merges only strictly newer pending local answers on reload", () => {
    const serverQuestions = [
      makeQuestion("aq-1", 2, 1),
      makeQuestion("aq-2", 3, 2),
    ];

    const localPending: PendingAnswerMap = {
      "aq-1": {
        attemptQuestionId: "aq-1",
        selectedOption: 4,
        isVisited: true,
        isMarkedForReview: true,
        clientRevision: 3, // newer than server rev 2
      },
      "aq-2": {
        attemptQuestionId: "aq-2",
        selectedOption: 1,
        isVisited: true,
        isMarkedForReview: false,
        clientRevision: 3, // already saved on server
      },
    };

    const { questions, remainingPending } = mergePendingIntoQuestions(
      serverQuestions,
      localPending
    );

    expect(questions[0].selectedOption).toBe(4);
    expect(questions[0].isMarkedForReview).toBe(true);
    expect(questions[1].selectedOption).toBe(2);
    expect(Object.keys(remainingPending)).toEqual(["aq-1"]);
  });

  // Verifies that if the user clicks a new option while a previous PATCH is still in flight,
  // acknowledging the older PATCH does NOT delete the newer dirty revision from the queue.
  it("retains newer in-flight revisions when pruning acknowledged batch items", () => {
    const current: PendingAnswerMap = {
      "aq-1": {
        attemptQuestionId: "aq-1",
        selectedOption: 3,
        isVisited: true,
        isMarkedForReview: false,
        clientRevision: 5,
      },
      "aq-2": {
        attemptQuestionId: "aq-2",
        selectedOption: 2,
        isVisited: true,
        isMarkedForReview: false,
        clientRevision: 2,
      },
    };

    const sent = [
      {
        attemptQuestionId: "aq-1",
        selectedOption: 1,
        isVisited: true,
        isMarkedForReview: false,
        clientRevision: 4, // older than current rev 5
      },
      {
        attemptQuestionId: "aq-2",
        selectedOption: 2,
        isVisited: true,
        isMarkedForReview: false,
        clientRevision: 2, // matches current rev 2
      },
    ];

    const pruned = pruneAcknowledgedPending(current, sent);
    expect(Object.keys(pruned)).toEqual(["aq-1"]);
    expect(pruned["aq-1"].clientRevision).toBe(5);
  });

  describe("auto-pause localStorage persistence", () => {
    beforeEach(() => {
      window.localStorage.clear();
    });

    it("persists, reloads, and clears frozen auto-pause state with a 5s grace window", () => {
      expect(AUTO_PAUSE_GRACE_MS).toBe(5000);
      expect(loadAutoPauseState("att-1")).toBeNull();

      saveAutoPauseState("att-1", {
        hiddenAt: 1700000000000,
        autoPaused: true,
        frozenRemainingSeconds: 2450,
      });

      expect(loadAutoPauseState("att-1")).toEqual({
        hiddenAt: 1700000000000,
        autoPaused: true,
        frozenRemainingSeconds: 2450,
      });

      clearAutoPauseState("att-1");
      expect(loadAutoPauseState("att-1")).toBeNull();
    });
  });
});