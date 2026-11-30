/**
 * @file myPreparationRepository.ts
 * @description
 * Lean D1 analytics & dashboard repository for Step 6C (`/prep/my-preparation`).
 *
 * Design Rules:
 * - Uses `db.batch()` to execute 4 focused SQL queries in one round-trip.
 * - Aggregates subject mastery directly from `prep_attempts` + `prep_attempt_questions`
 *   + `prep_attempt_answers` (`is_canceled = 0`, `status IN ('submitted', 'auto_submitted')`),
 *   treating Official Papers and Custom Practice uniformly.
 * - Enforces Weak-Subject Minimum Sample Threshold (`MIN_WEAK_SUBJECT_SAMPLES = 10`):
 *   - `< 10` attempted questions -> `'insufficient_data'`
 *   - `>= 10` and `< 50%` accuracy -> `'weak'`
 *   - `>= 10` and `50%..74.9%` -> `'moderate'`
 *   - `>= 10` and `>= 75%` -> `'strong'`
 */

import type { D1DatabaseLike } from "@/lib/cloudflare/d1";
import type {
  AttemptKind,
  AttemptMode,
  AttemptStatus,
} from "@/features/prep/repositories/attemptRepository";

export const MIN_WEAK_SUBJECT_SAMPLES = 10;

export type SubjectMasteryBand =
  | "weak"
  | "moderate"
  | "strong"
  | "insufficient_data";

export interface PreparationOverviewKpis {
  submittedOfficialCount: number;
  submittedCustomCount: number;
  totalSubmittedAttempts: number;
  totalSolved: number;
  totalCorrect: number;
  overallAccuracyPercent: number;
  totalActiveTimeSeconds: number;
  bookmarkCount: number;
  mistakesNeedsPracticeCount: number;
  mistakesImprovedCount: number;
}

export interface SubjectMasteryRow {
  subject: string;
  totalSeen: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  accuracyPercent: number;
  masteryBand: SubjectMasteryBand;
}

export interface PreparationAttemptItem {
  id: string;
  title: string;
  attemptKind: AttemptKind;
  mode: AttemptMode;
  status: AttemptStatus;
  sourceExamId: string | null;
  examYear: number | null;
  examSlug: string | null;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  marksObtained: number | null;
  marksMaximum: number | null;
  accuracyPercent: number | null;
  startedAt: string;
  submittedAt: string | null;
  updatedAt: string;
}

export interface MyPreparationSummary {
  overview: PreparationOverviewKpis;
  subjects: SubjectMasteryRow[];
  activeAttempts: PreparationAttemptItem[];
  recentAttempts: PreparationAttemptItem[];
}

export function classifySubjectMastery(
  attemptedCount: number,
  accuracyPercent: number
): SubjectMasteryBand {
  if (attemptedCount < MIN_WEAK_SUBJECT_SAMPLES) {
    return "insufficient_data";
  }
  if (accuracyPercent < 50) {
    return "weak";
  }
  if (accuracyPercent < 75) {
    return "moderate";
  }
  return "strong";
}

function round1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

function resolveAttemptTitle(
  examTitle: string | null,
  configSnapshotJson: string | null,
  attemptKind: AttemptKind
): string {
  if (examTitle && examTitle.trim()) {
    return examTitle;
  }
  if (configSnapshotJson) {
    try {
      const parsed = JSON.parse(configSnapshotJson) as { exam_title?: unknown };
      if (typeof parsed.exam_title === "string" && parsed.exam_title.trim()) {
        return parsed.exam_title;
      }
    } catch {
      // Fallback below
    }
  }
  if (attemptKind === "guest_sample") return "MPSC Guest Sample";
  if (attemptKind === "custom_practice") return "Custom PYQ Practice";
  return "Previous Year Paper";
}

const BAND_SORT_ORDER: Record<SubjectMasteryBand, number> = {
  weak: 0,
  moderate: 1,
  strong: 2,
  insufficient_data: 3,
};

export async function getMyPreparationSummary(
  db: D1DatabaseLike,
  userId: string
): Promise<MyPreparationSummary> {
  const [kpiRes, subjectRes, attemptsRes, studyRes] = await db.batch([
    // Query 1: Overview KPIs across submitted attempts
    db
      .prepare(
        `SELECT
           SUM(CASE WHEN attempt_kind = 'official_paper' THEN 1 ELSE 0 END) AS submitted_official,
           SUM(CASE WHEN attempt_kind = 'custom_practice' THEN 1 ELSE 0 END) AS submitted_custom,
           COUNT(*) AS total_submitted,
           COALESCE(SUM(answered_count), 0) AS total_solved,
           COALESCE(SUM(correct_count), 0) AS total_correct,
           COALESCE(SUM(active_time_seconds), 0) AS total_active_time_seconds
         FROM prep_attempts
         WHERE user_id = ?1
           AND status IN ('submitted', 'auto_submitted')`
      )
      .bind(userId),

    // Query 2: Subject Breakdown from snapshotted questions & answers
    db
      .prepare(
        `SELECT
           q.subject,
           COUNT(*) AS total_seen,
           SUM(CASE WHEN a.selected_option IS NOT NULL THEN 1 ELSE 0 END) AS attempted_count,
           SUM(CASE WHEN a.selected_option IS NOT NULL AND a.selected_option = q.correct_option THEN 1 ELSE 0 END) AS correct_count,
           SUM(CASE WHEN a.selected_option IS NOT NULL AND a.selected_option != q.correct_option THEN 1 ELSE 0 END) AS incorrect_count
         FROM prep_attempts att
         INNER JOIN prep_attempt_questions q ON q.attempt_id = att.id
         LEFT JOIN prep_attempt_answers a
           ON a.attempt_id = att.id AND a.attempt_question_id = q.id
         WHERE att.user_id = ?1
           AND att.status IN ('submitted', 'auto_submitted')
           AND q.is_canceled = 0
         GROUP BY q.subject
         ORDER BY attempted_count DESC, q.subject ASC`
      )
      .bind(userId),

    // Query 3: Active & Recent Attempts (limit 20)
    db
      .prepare(
        `SELECT
           att.id, att.attempt_kind, att.mode, att.status, att.source_exam_id,
           att.total_questions,
           CASE
             WHEN att.status IN ('in_progress', 'paused') THEN (
               SELECT COUNT(*)
               FROM prep_attempt_answers aa
               WHERE aa.attempt_id = att.id AND aa.selected_option IS NOT NULL
             )
             ELSE att.answered_count
           END AS answered_count,
           att.correct_count,
           att.marks_obtained, att.marks_maximum, att.accuracy_percent,
           att.config_snapshot_json, att.started_at, att.submitted_at, att.updated_at,
           e.title AS exam_title, e.exam_year, e.slug AS exam_slug
         FROM prep_attempts att
         LEFT JOIN pyq_exams e ON e.id = att.source_exam_id
         WHERE att.user_id = ?1
           AND att.status != 'discarded'
         ORDER BY
           CASE WHEN att.status IN ('in_progress', 'paused') THEN 0 ELSE 1 END ASC,
           att.updated_at DESC
         LIMIT 20`
      )
      .bind(userId),

    // Query 4: Study Tool Counts
    db
      .prepare(
        `SELECT
           (SELECT COUNT(*) FROM prep_bookmarks WHERE user_id = ?1) AS bookmark_count,
           (SELECT COALESCE(SUM(CASE WHEN status = 'needs_practice' THEN 1 ELSE 0 END), 0)
            FROM prep_mistake_items WHERE user_id = ?1) AS mistakes_needs_practice,
           (SELECT COALESCE(SUM(CASE WHEN status = 'improved' THEN 1 ELSE 0 END), 0)
            FROM prep_mistake_items WHERE user_id = ?1) AS mistakes_improved`
      )
      .bind(userId),
  ]);

  const kpiRow = (kpiRes?.results?.[0] ?? {}) as Record<string, unknown>;
  const studyRow = (studyRes?.results?.[0] ?? {}) as Record<string, unknown>;

  const totalSolved = Number(kpiRow.total_solved ?? 0);
  const totalCorrect = Number(kpiRow.total_correct ?? 0);

  const overview: PreparationOverviewKpis = {
    submittedOfficialCount: Number(kpiRow.submitted_official ?? 0),
    submittedCustomCount: Number(kpiRow.submitted_custom ?? 0),
    totalSubmittedAttempts: Number(kpiRow.total_submitted ?? 0),
    totalSolved,
    totalCorrect,
    overallAccuracyPercent:
      totalSolved > 0 ? round1((totalCorrect / totalSolved) * 100) : 0,
    totalActiveTimeSeconds: Number(kpiRow.total_active_time_seconds ?? 0),
    bookmarkCount: Number(studyRow.bookmark_count ?? 0),
    mistakesNeedsPracticeCount: Number(studyRow.mistakes_needs_practice ?? 0),
    mistakesImprovedCount: Number(studyRow.mistakes_improved ?? 0),
  };

  const subjects: SubjectMasteryRow[] = ((subjectRes?.results ?? []) as Array<
    Record<string, unknown>
  >)
    .map((r) => {
      const attemptedCount = Number(r.attempted_count ?? 0);
      const correctCount = Number(r.correct_count ?? 0);
      const incorrectCount = Number(r.incorrect_count ?? 0);
      const accuracyPercent =
        attemptedCount > 0 ? round1((correctCount / attemptedCount) * 100) : 0;
      return {
        subject: String(r.subject ?? ""),
        totalSeen: Number(r.total_seen ?? 0),
        attemptedCount,
        correctCount,
        incorrectCount,
        accuracyPercent,
        masteryBand: classifySubjectMastery(attemptedCount, accuracyPercent),
      };
    })
    .sort((a, b) => {
      const bandDiff =
        BAND_SORT_ORDER[a.masteryBand] - BAND_SORT_ORDER[b.masteryBand];
      if (bandDiff !== 0) return bandDiff;
      if (a.masteryBand === "weak" || a.masteryBand === "moderate") {
        return a.accuracyPercent - b.accuracyPercent;
      }
      return b.attemptedCount - a.attemptedCount;
    });

  const allAttempts: PreparationAttemptItem[] = (
    (attemptsRes?.results ?? []) as Array<Record<string, unknown>>
  ).map((r) => {
    const attemptKind = r.attempt_kind as AttemptKind;
    return {
      id: String(r.id),
      title: resolveAttemptTitle(
        (r.exam_title as string | null) ?? null,
        (r.config_snapshot_json as string | null) ?? null,
        attemptKind
      ),
      attemptKind,
      mode: r.mode as AttemptMode,
      status: r.status as AttemptStatus,
      sourceExamId: (r.source_exam_id as string | null) ?? null,
      examYear: r.exam_year !== null && r.exam_year !== undefined ? Number(r.exam_year) : null,
      examSlug: (r.exam_slug as string | null) ?? null,
      totalQuestions: Number(r.total_questions ?? 0),
      answeredCount: Number(r.answered_count ?? 0),
      correctCount: Number(r.correct_count ?? 0),
      marksObtained:
        r.marks_obtained !== null && r.marks_obtained !== undefined
          ? Number(r.marks_obtained)
          : null,
      marksMaximum:
        r.marks_maximum !== null && r.marks_maximum !== undefined
          ? Number(r.marks_maximum)
          : null,
      accuracyPercent:
        r.accuracy_percent !== null && r.accuracy_percent !== undefined
          ? Number(r.accuracy_percent)
          : null,
      startedAt: String(r.started_at),
      submittedAt: (r.submitted_at as string | null) ?? null,
      updatedAt: String(r.updated_at),
    };
  });

  const activeAttempts = allAttempts.filter(
    (a) => a.status === "in_progress" || a.status === "paused"
  );
  const recentAttempts = allAttempts.filter(
    (a) => a.status === "submitted" || a.status === "auto_submitted"
  );

  return {
    overview,
    subjects,
    activeAttempts,
    recentAttempts,
  };
}
