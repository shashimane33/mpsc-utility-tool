import {
  computeRemainingSeconds,
  type AttemptQuestionWithAnswerRow,
  type AttemptRow,
} from "@/features/prep/repositories/attemptRepository";
import {
  parseQuestionLangJson,
  type ParsedQuestionLang,
} from "@/features/prep/domain/questionParser";

export interface SerializedAttemptQuestion {
  attemptQuestionId: string;
  sourceQuestionId: string;
  originalQNo: number;
  displayOrder: number;
  subject: string;
  topic: string | null;
  marksPositive: number;
  marksNegative: number;
  hasImage: boolean;
  imageUrl: string | null;
  imageDescription: string | null;
  marathi: ParsedQuestionLang;
  english: ParsedQuestionLang;
  isCanceled: boolean;
  correctOption: number | null;
  selectedOption: number | null;
  isVisited: boolean;
  isMarkedForReview: boolean;
  isPracticeSubmitted: boolean;
  isBookmarked: boolean;
  clientRevision: number;
  explanationMar?: string | null;
  explanationEn?: string | null;
  explanationImageUrl?: string | null;
  explanationImageAlt?: string | null;
}

export interface SerializedAttemptPayload {
  attempt: {
    id: string;
    attemptKind: AttemptRow["attempt_kind"];
    mode: AttemptRow["mode"];
    sourceExamId: string | null;
    status: AttemptRow["status"];
    language: AttemptRow["language"];
    durationSeconds: number | null;
    remainingSeconds: number | null;
    startedAt: string;
    deadlineAt: string | null;
    pausedAt: string | null;
    submittedAt: string | null;
    activeTimeSeconds: number;
    totalQuestions: number;
    scoredQuestions: number;
    canceledQuestions: number;
    answeredCount: number;
    correctCount: number;
    incorrectCount: number;
    unansweredCount: number;
    marksObtained: number | null;
    marksMaximum: number | null;
    accuracyPercent: number | null;
    subjectSummary: unknown[] | null;
    configSnapshot: Record<string, unknown> | null;
    version: number;
  };
  questions: SerializedAttemptQuestion[];
}

function safeParseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function serializeAttemptResponse(
  attempt: AttemptRow,
  questions: AttemptQuestionWithAnswerRow[],
  nowMs = Date.now(),
  bookmarkedQuestionIds?: ReadonlySet<string>
): SerializedAttemptPayload {
  const isFinished =
    attempt.status === "submitted" || attempt.status === "auto_submitted";

  return {
    attempt: {
      id: attempt.id,
      attemptKind: attempt.attempt_kind,
      mode: attempt.mode,
      sourceExamId: attempt.source_exam_id,
      status: attempt.status,
      language: attempt.language,
      durationSeconds: attempt.duration_seconds,
      remainingSeconds: computeRemainingSeconds(attempt, nowMs),
      startedAt: attempt.started_at,
      deadlineAt: attempt.deadline_at,
      pausedAt: attempt.paused_at,
      submittedAt: attempt.submitted_at,
      activeTimeSeconds: attempt.active_time_seconds,
      totalQuestions: attempt.total_questions,
      scoredQuestions: attempt.scored_questions,
      canceledQuestions: attempt.canceled_questions,
      answeredCount: attempt.answered_count,
      correctCount: attempt.correct_count,
      incorrectCount: attempt.incorrect_count,
      unansweredCount: attempt.unanswered_count,
      marksObtained: attempt.marks_obtained,
      marksMaximum: attempt.marks_maximum,
      accuracyPercent: attempt.accuracy_percent,
      subjectSummary: safeParseJson<unknown[]>(attempt.subject_summary_json),
      configSnapshot: safeParseJson<Record<string, unknown>>(
        attempt.config_snapshot_json
      ),
      version: attempt.version,
    },
    questions: questions.map((q) => {
      const canRevealKey =
        isFinished ||
        q.is_canceled === 1 ||
        (attempt.mode === "practice" && q.is_practice_submitted === 1);

      const canIncludeExplanations =
        isFinished ||
        (attempt.mode === "practice" &&
          (q.is_practice_submitted === 1 || q.is_canceled === 1));

      return {
        attemptQuestionId: q.attempt_question_id,
        sourceQuestionId: q.source_question_id,
        originalQNo: q.original_q_no,
        displayOrder: q.display_order,
        subject: q.subject,
        topic: q.topic,
        marksPositive: q.marks_positive,
        marksNegative: q.marks_negative,
        hasImage: q.has_image === 1,
        imageUrl: q.image_url,
        imageDescription: q.image_description,
        marathi: parseQuestionLangJson(q.marathi_json),
        english: parseQuestionLangJson(q.english_json),
        isCanceled: q.is_canceled === 1,
        correctOption: canRevealKey ? q.correct_option : null,
        selectedOption: q.selected_option,
        isVisited: q.is_visited === 1,
        isMarkedForReview: q.is_marked_for_review === 1,
        isPracticeSubmitted: q.is_practice_submitted === 1,
        isBookmarked: bookmarkedQuestionIds
          ? bookmarkedQuestionIds.has(q.source_question_id)
          : false,
        clientRevision: q.client_revision,
        ...(canIncludeExplanations
          ? {
              explanationMar: q.explanation_mar ?? null,
              explanationEn: q.explanation_en ?? null,
              explanationImageUrl: q.explanation_image_url ?? null,
              explanationImageAlt: q.explanation_image_alt ?? null,
            }
          : {}),
      };
    }),
  };
}