/**
 * @file studyToolsRepository.ts
 * @description
 * Cloudflare D1 persistence layer for Phase 6 MPSC Prep Study Tools:
 * - Bookmarks (`prep_bookmarks`)
 * - Mistake Notebook (`prep_mistake_events`, `prep_mistake_items`)
 * - Launching Practice Mode retry/drill sessions from saved bookmarks or mistakes
 *
 * Key Invariants for Maintainers & Future Edits:
 * 1. User Scoping: Every query and mutation filters by `user_id` derived from
 *    server-verified `requirePrepUser()`, never client-supplied IDs.
 * 2. Published-Only Visibility: Reads join `pyq_exams` with
 *    `publication_status = 'published'` so draft/archived questions never leak.
 * 3. Explanations Out of Scope: `pyq_questions.explanation` is intentionally
 *    omitted from queries/DTOs per launch scope (`mpsc-prep` skill).
 * 4. Mistake Notebook Scope (Confirmed Policy):
 *    - Both WRONG selections (`selected_option IS NOT NULL AND selected_option != correct_option`)
 *      AND UNATTEMPTED non-cancelled questions (`selected_option IS NULL`) enter
 *      `prep_mistake_items` (`status = 'needs_practice'`, `wrong_count` incremented)
 *      and append an event to `prep_mistake_events` (`is_correct = 0`).
 *    - When a previously tracked question is answered correctly (`is_correct = 1`),
 *      an event is appended and `prep_mistake_items.status` transitions to `'improved'`
 *      while PRESERVING `wrong_count` so historical error frequency remains visible.
 *    - Discarded attempts (`status = 'discarded'`) never trigger mistake ingestion.
 */

import {
  queryAll,
  queryFirst,
  type D1DatabaseLike,
  type D1PreparedStatementLike,
} from "@/lib/cloudflare/d1";
import {
  parseQuestionLangJson,
  type ParsedQuestionLang,
} from "@/features/prep/domain/questionParser";
import type { AttemptLanguage } from "@/features/prep/repositories/attemptRepository";

export type MistakeStatus = "needs_practice" | "improved";
export type MistakeStatusFilter = MistakeStatus | "all";
export type MistakeMissReasonFilter = "all" | "wrong" | "unattempted";

export interface BookmarkedQuestionItem {
  bookmarkId: string;
  questionId: string;
  bookmarkedAt: string;
  examId: string;
  examTitle: string;
  examCode: string;
  stage: string;
  examYear: number;
  examSlug: string | null;
  qNo: number;
  subject: string;
  topic: string | null;
  marksPositive: number;
  marksNegative: number;
  hasImage: boolean;
  imageUrl: string | null;
  imageDescription: string | null;
  marathi: ParsedQuestionLang;
  english: ParsedQuestionLang;
  correctOption: number | null;
  isCanceled: boolean;
  explanationMar?: string | null;
  explanationEn?: string | null;
  explanationImageUrl?: string | null;
  explanationImageAlt?: string | null;
}

export interface MistakeNotebookItem {
  mistakeItemId: string;
  questionId: string;
  status: MistakeStatus;
  wrongCount: number;
  lastWrongAt: string | null;
  lastCorrectAt: string | null;
  lastAttemptId: string | null;
  updatedAt: string;
  /** Latest miss selection (`null` = Unattempted / Skipped, `1..4` = Wrong Choice) */
  lastWrongSelectedOption: number | null;
  missType: "unattempted" | "wrong";
  examId: string;
  examTitle: string;
  examCode: string;
  stage: string;
  examYear: number;
  examSlug: string | null;
  qNo: number;
  subject: string;
  topic: string | null;
  marksPositive: number;
  marksNegative: number;
  hasImage: boolean;
  imageUrl: string | null;
  imageDescription: string | null;
  marathi: ParsedQuestionLang;
  english: ParsedQuestionLang;
  correctOption: number | null;
  isCanceled: boolean;
  explanationMar?: string | null;
  explanationEn?: string | null;
  explanationImageUrl?: string | null;
  explanationImageAlt?: string | null;
}

export interface MistakeNotebookSummary {
  totalCount: number;
  needsPracticeCount: number;
  improvedCount: number;
  wrongCount: number;
  unattemptedCount: number;
  incorrectNeedsPracticeCount: number;
  incorrectImprovedCount: number;
  unattemptedNeedsPracticeCount: number;
  unattemptedImprovedCount: number;
  subjects: string[];
}

export interface MistakeOutcomeInput {
  sourceQuestionId: string;
  attemptId: string;
  /** `null` when question was left unattempted on submit */
  selectedOption: number | null;
  isCorrect: 0 | 1;
}

interface RawBookmarkRow {
  bookmark_id: string;
  question_id: string;
  bookmarked_at: string;
  exam_id: string;
  q_no: number;
  subject: string;
  topic: string | null;
  marks_positive: number;
  marks_negative: number;
  has_image: number;
  image_url: string | null;
  image_description: string | null;
  marathi_json: string;
  english_json: string;
  correct_option: number | null;
  is_canceled: number;
  explanation_mar: string | null;
  explanation_en: string | null;
  explanation_image_url: string | null;
  explanation_image_alt: string | null;
  exam_title: string;
  exam_code: string;
  stage: string;
  exam_year: number;
  exam_slug: string | null;
}

interface RawMistakeRow {
  mistake_item_id: string;
  question_id: string;
  status: MistakeStatus;
  wrong_count: number;
  last_wrong_at: string | null;
  last_correct_at: string | null;
  last_attempt_id: string | null;
  updated_at: string;
  last_wrong_selected_option: number | null;
  exam_id: string;
  q_no: number;
  subject: string;
  topic: string | null;
  marks_positive: number;
  marks_negative: number;
  has_image: number;
  image_url: string | null;
  image_description: string | null;
  marathi_json: string;
  english_json: string;
  correct_option: number | null;
  is_canceled: number;
  explanation_mar: string | null;
  explanation_en: string | null;
  explanation_image_url: string | null;
  explanation_image_alt: string | null;
  exam_title: string;
  exam_code: string;
  stage: string;
  exam_year: number;
  exam_slug: string | null;
}

function toSqliteUtc(ms = Date.now()): string {
  return new Date(ms).toISOString().replace("T", " ").slice(0, 19);
}

/**
 * Executes D1 statements in bounded chunks so large 100-question attempts
 * never hit SQLite/D1 batch or parameter limits.
 */
async function runBatchChunked(
  db: D1DatabaseLike,
  statements: D1PreparedStatementLike[],
  chunkSize = 50
): Promise<void> {
  if (statements.length === 0) return;
  for (let i = 0; i < statements.length; i += chunkSize) {
    const slice = statements.slice(i, i + chunkSize);
    if (typeof db.batch === "function") {
      await db.batch(slice);
    } else {
      for (const stmt of slice) {
        await stmt.run();
      }
    }
  }
}

/**
 * Adds a question to the user's bookmarks if it belongs to a published exam.
 * Idempotent via `ON CONFLICT(user_id, question_id) DO NOTHING`.
 */
export async function upsertBookmark(
  db: D1DatabaseLike,
  userId: string,
  questionId: string
): Promise<{ created: boolean; foundPublishedQuestion: boolean }> {
  const exists = await queryFirst<{ id: string }>(
    db,
    `SELECT q.id
     FROM pyq_questions q
     INNER JOIN pyq_exams e ON e.id = q.exam_id
     WHERE q.id = ?
       AND e.publication_status = 'published'
     LIMIT 1`,
    [questionId]
  );

  if (!exists) {
    return { created: false, foundPublishedQuestion: false };
  }

  const res = await db
    .prepare(
      `INSERT INTO prep_bookmarks (id, user_id, question_id, created_at)
       VALUES (?, ?, ?, datetime('now'))
       ON CONFLICT(user_id, question_id) DO NOTHING`
    )
    .bind(crypto.randomUUID(), userId, questionId)
    .run();

  return {
    created: Number(res.meta?.changes ?? 0) > 0,
    foundPublishedQuestion: true,
  };
}

/**
 * Removes a question from the user's bookmarks.
 */
export async function removeBookmark(
  db: D1DatabaseLike,
  userId: string,
  questionId: string
): Promise<boolean> {
  const res = await db
    .prepare(
      `DELETE FROM prep_bookmarks
       WHERE user_id = ?
         AND question_id = ?`
    )
    .bind(userId, questionId)
    .run();

  return Number(res.meta?.changes ?? 0) > 0;
}

/**
 * Returns the subset of `questionIds` that are currently bookmarked by `userId`.
 * Used to hydrate `isBookmarked` flags on Attempt Runner and Attempt Result screens.
 */
export async function getUserBookmarkedQuestionIds(
  db: D1DatabaseLike,
  userId: string,
  questionIds: string[]
): Promise<Set<string>> {
  const result = new Set<string>();
  const uniqueIds = Array.from(new Set(questionIds.filter(Boolean)));
  if (uniqueIds.length === 0) return result;

  const chunkSize = 80;
  for (let i = 0; i < uniqueIds.length; i += chunkSize) {
    const chunk = uniqueIds.slice(i, i + chunkSize);
    const placeholders = chunk.map(() => "?").join(", ");
    const rows = await queryAll<{ question_id: string }>(
      db,
      `SELECT question_id
       FROM prep_bookmarks
       WHERE user_id = ?
         AND question_id IN (${placeholders})`,
      [userId, ...chunk]
    );
    for (const row of rows) {
      result.add(row.question_id);
    }
  }

  return result;
}

/**
 * Lists all bookmarked questions for a user across published exams.
 */
export async function listUserBookmarks(
  db: D1DatabaseLike,
  userId: string,
  filters?: { subject?: string; examId?: string }
): Promise<{ items: BookmarkedQuestionItem[]; subjects: string[] }> {
  const subjectFilter = filters?.subject?.trim() ?? "";
  const examIdFilter = filters?.examId?.trim() ?? "";

  const rows = await queryAll<RawBookmarkRow>(
    db,
    `SELECT
       b.id AS bookmark_id,
       b.question_id,
       b.created_at AS bookmarked_at,
       q.exam_id,
       q.q_no,
       q.subject,
       q.topic,
       q.marks_positive,
       q.marks_negative,
       q.has_image,
       q.image_url,
       q.image_description,
       q.marathi_json,
       q.english_json,
       q.correct_option,
       q.is_canceled,
       q.explanation_mar,
       q.explanation_en,
       q.explanation_image_url,
       q.explanation_image_alt,
       e.title AS exam_title,
       e.exam_code,
       e.stage,
       e.exam_year,
       e.slug AS exam_slug
     FROM prep_bookmarks b
     INNER JOIN pyq_questions q ON q.id = b.question_id
     INNER JOIN pyq_exams e ON e.id = q.exam_id
     WHERE b.user_id = ?
       AND e.publication_status = 'published'
       AND (? = '' OR q.subject = ?)
       AND (? = '' OR q.exam_id = ?)
     ORDER BY b.created_at DESC, q.q_no ASC`,
    [userId, subjectFilter, subjectFilter, examIdFilter, examIdFilter]
  );

  const subjectRows = await queryAll<{ subject: string }>(
    db,
    `SELECT DISTINCT q.subject
     FROM prep_bookmarks b
     INNER JOIN pyq_questions q ON q.id = b.question_id
     INNER JOIN pyq_exams e ON e.id = q.exam_id
     WHERE b.user_id = ?
       AND e.publication_status = 'published'
     ORDER BY q.subject ASC`,
    [userId]
  );

  return {
    items: rows.map((row) => ({
      bookmarkId: row.bookmark_id,
      questionId: row.question_id,
      bookmarkedAt: row.bookmarked_at,
      examId: row.exam_id,
      examTitle: row.exam_title,
      examCode: row.exam_code,
      stage: row.stage,
      examYear: row.exam_year,
      examSlug: row.exam_slug,
      qNo: row.q_no,
      subject: row.subject,
      topic: row.topic,
      marksPositive: row.marks_positive,
      marksNegative: row.marks_negative,
      hasImage: row.has_image === 1,
      imageUrl: row.image_url,
      imageDescription: row.image_description,
      marathi: parseQuestionLangJson(row.marathi_json),
      english: parseQuestionLangJson(row.english_json),
      correctOption: row.correct_option,
      isCanceled: row.is_canceled === 1,
      explanationMar: row.explanation_mar ?? null,
      explanationEn: row.explanation_en ?? null,
      explanationImageUrl: row.explanation_image_url ?? null,
      explanationImageAlt: row.explanation_image_alt ?? null,
    })),
    subjects: subjectRows.map((r) => r.subject),
  };
}

/**
 * Records evaluated question outcomes from Practice checks or Attempt submissions
 * into `prep_mistake_events` and upserts `prep_mistake_items`.
 *
 * Transition Rules:
 * - `isCorrect === 0` (wrong selection OR unattempted non-cancelled question):
 *   Inserts an event (`is_correct = 0`, `selected_option = null | 1..4`) and
 *   upserts `prep_mistake_items` (`status = 'needs_practice'`, `wrong_count + 1`).
 * - `isCorrect === 1`:
 *   Only acts if `(user_id, sourceQuestionId)` is ALREADY tracked in `prep_mistake_items`.
 *   Inserts an event (`is_correct = 1`) and updates `status = 'improved'` +
 *   `last_correct_at` while preserving `wrong_count` untouched.
 */
/**
 * Builds D1 statements for mistake-event + mistake-item persistence so callers
 * can either run them via `recordMistakeOutcomesBatch` or bundle them into a
 * single atomic `db.batch(...)` alongside answer persistence.
 */
export function buildMistakeOutcomeStatements(
  db: D1DatabaseLike,
  userId: string,
  outcomes: MistakeOutcomeInput[],
  trackedCorrectIds: ReadonlySet<string>,
  nowMs = Date.now()
): {
  statements: D1PreparedStatementLike[];
  missesRecorded: number;
  improvementsRecorded: number;
} {
  if (outcomes.length === 0) {
    return { statements: [], missesRecorded: 0, improvementsRecorded: 0 };
  }

  const misses = outcomes.filter((o) => o.isCorrect === 0);
  const corrects = outcomes.filter((o) => o.isCorrect === 1);
  const nowStr = toSqliteUtc(nowMs);
  const statements: D1PreparedStatementLike[] = [];

  for (const item of misses) {
    statements.push(
      db
        .prepare(
          `INSERT INTO prep_mistake_events (
            id, user_id, question_id, attempt_id, selected_option, is_correct, occurred_at
          ) VALUES (?, ?, ?, ?, ?, 0, ?)`
        )
        .bind(
          crypto.randomUUID(),
          userId,
          item.sourceQuestionId,
          item.attemptId,
          item.selectedOption,
          nowStr
        )
    );

    statements.push(
      db
        .prepare(
          `INSERT INTO prep_mistake_items (
            id, user_id, question_id, status, wrong_count,
            last_wrong_at, last_attempt_id, created_at, updated_at
          ) VALUES (?, ?, ?, 'needs_practice', 1, ?, ?, ?, ?)
          ON CONFLICT(user_id, question_id) DO UPDATE SET
            status = 'needs_practice',
            wrong_count = prep_mistake_items.wrong_count + 1,
            last_wrong_at = excluded.last_wrong_at,
            last_attempt_id = excluded.last_attempt_id,
            updated_at = excluded.updated_at`
        )
        .bind(
          crypto.randomUUID(),
          userId,
          item.sourceQuestionId,
          nowStr,
          item.attemptId,
          nowStr,
          nowStr
        )
    );
  }

  let improvementsRecorded = 0;
  for (const item of corrects) {
    if (!trackedCorrectIds.has(item.sourceQuestionId)) {
      continue;
    }
    improvementsRecorded += 1;

    statements.push(
      db
        .prepare(
          `INSERT INTO prep_mistake_events (
            id, user_id, question_id, attempt_id, selected_option, is_correct, occurred_at
          ) VALUES (?, ?, ?, ?, ?, 1, ?)`
        )
        .bind(
          crypto.randomUUID(),
          userId,
          item.sourceQuestionId,
          item.attemptId,
          item.selectedOption,
          nowStr
        )
    );

    // Transition status to 'improved' while preserving historical wrong_count
    statements.push(
      db
        .prepare(
          `UPDATE prep_mistake_items
           SET status = 'improved',
               last_correct_at = ?,
               last_attempt_id = ?,
               updated_at = ?
           WHERE user_id = ?
             AND question_id = ?`
        )
        .bind(nowStr, item.attemptId, nowStr, userId, item.sourceQuestionId)
    );
  }

  return {
    statements,
    missesRecorded: misses.length,
    improvementsRecorded,
  };
}

export async function recordMistakeOutcomesBatch(
  db: D1DatabaseLike,
  userId: string,
  outcomes: MistakeOutcomeInput[],
  nowMs = Date.now()
): Promise<{ missesRecorded: number; improvementsRecorded: number }> {
  if (outcomes.length === 0) {
    return { missesRecorded: 0, improvementsRecorded: 0 };
  }

  const corrects = outcomes.filter((o) => o.isCorrect === 1);

  // Determine which correct answers correspond to questions already in Mistake Notebook
  const trackedCorrectIds = new Set<string>();
  if (corrects.length > 0) {
    const uniqueCorrectIds = Array.from(
      new Set(corrects.map((c) => c.sourceQuestionId))
    );
    const chunkSize = 80;
    for (let i = 0; i < uniqueCorrectIds.length; i += chunkSize) {
      const chunk = uniqueCorrectIds.slice(i, i + chunkSize);
      const placeholders = chunk.map(() => "?").join(", ");
      const existingRows = await queryAll<{ question_id: string }>(
        db,
        `SELECT question_id
         FROM prep_mistake_items
         WHERE user_id = ?
           AND question_id IN (${placeholders})`,
        [userId, ...chunk]
      );
      for (const row of existingRows) {
        trackedCorrectIds.add(row.question_id);
      }
    }
  }

  const { statements, missesRecorded, improvementsRecorded } =
    buildMistakeOutcomeStatements(
      db,
      userId,
      outcomes,
      trackedCorrectIds,
      nowMs
    );

  await runBatchChunked(db, statements);

  return {
    missesRecorded,
    improvementsRecorded,
  };
}

/**
 * Lists Mistake Notebook items for a user, enriched with the latest miss event's
 * `selected_option` so UI distinguishes `wrong` vs `unattempted` skips.
 */
export async function listUserMistakeItems(
  db: D1DatabaseLike,
  userId: string,
  filters?: {
    status?: MistakeStatusFilter;
    subject?: string;
    missReason?: MistakeMissReasonFilter;
  }
): Promise<{ items: MistakeNotebookItem[]; summary: MistakeNotebookSummary }> {
  const statusFilter: MistakeStatusFilter = filters?.status ?? "all";
  const subjectFilter = filters?.subject?.trim() ?? "";
  const missReasonFilter: MistakeMissReasonFilter =
    filters?.missReason ?? "all";

  const rows = await queryAll<RawMistakeRow>(
    db,
    `WITH latest_wrong_events AS (
       SELECT
         question_id,
         selected_option,
         ROW_NUMBER() OVER (
           PARTITION BY question_id
           ORDER BY occurred_at DESC, rowid DESC
         ) AS rn
       FROM prep_mistake_events
       WHERE user_id = ?
         AND is_correct = 0
     )
     SELECT
       m.id AS mistake_item_id,
       m.question_id,
       m.status,
       m.wrong_count,
       m.last_wrong_at,
       m.last_correct_at,
       m.last_attempt_id,
       m.updated_at,
       lwe.selected_option AS last_wrong_selected_option,
       q.exam_id,
       q.q_no,
       q.subject,
       q.topic,
       q.marks_positive,
       q.marks_negative,
       q.has_image,
       q.image_url,
       q.image_description,
       q.marathi_json,
       q.english_json,
       q.correct_option,
       q.is_canceled,
       q.explanation_mar,
       q.explanation_en,
       q.explanation_image_url,
       q.explanation_image_alt,
       e.title AS exam_title,
       e.exam_code,
       e.stage,
       e.exam_year,
       e.slug AS exam_slug
     FROM prep_mistake_items m
     INNER JOIN pyq_questions q ON q.id = m.question_id
     INNER JOIN pyq_exams e ON e.id = q.exam_id
     LEFT JOIN latest_wrong_events lwe
       ON lwe.question_id = m.question_id
      AND lwe.rn = 1
     WHERE m.user_id = ?
       AND e.publication_status = 'published'
       AND q.is_canceled = 0
       AND (? = 'all' OR m.status = ?)
       AND (? = '' OR q.subject = ?)
       AND (
         ? = 'all'
         OR (? = 'wrong' AND lwe.selected_option IS NOT NULL)
         OR (? = 'unattempted' AND lwe.selected_option IS NULL)
       )
     ORDER BY
       CASE WHEN m.status = 'needs_practice' THEN 0 ELSE 1 END ASC,
       m.updated_at DESC`,
    [
      userId,
      userId,
      statusFilter,
      statusFilter,
      subjectFilter,
      subjectFilter,
      missReasonFilter,
      missReasonFilter,
      missReasonFilter,
    ]
  );

  // Fetch unfiltered summary counts for the user's header KPIs & subject dropdown
  const summaryRows = await queryAll<{
    status: MistakeStatus;
    subject: string;
    last_wrong_selected_option: number | null;
  }>(
    db,
    `WITH latest_wrong_events AS (
       SELECT
         question_id,
         selected_option,
         ROW_NUMBER() OVER (
           PARTITION BY question_id
           ORDER BY occurred_at DESC, rowid DESC
         ) AS rn
       FROM prep_mistake_events
       WHERE user_id = ?
         AND is_correct = 0
     )
     SELECT
       m.status,
       q.subject,
       lwe.selected_option AS last_wrong_selected_option
     FROM prep_mistake_items m
     INNER JOIN pyq_questions q ON q.id = m.question_id
     INNER JOIN pyq_exams e ON e.id = q.exam_id
     LEFT JOIN latest_wrong_events lwe
       ON lwe.question_id = m.question_id
      AND lwe.rn = 1
     WHERE m.user_id = ?
       AND e.publication_status = 'published'
       AND q.is_canceled = 0`,
    [userId, userId]
  );

  let needsPracticeCount = 0;
  let improvedCount = 0;
  let wrongCount = 0;
  let unattemptedCount = 0;
  let incorrectNeedsPracticeCount = 0;
  let incorrectImprovedCount = 0;
  let unattemptedNeedsPracticeCount = 0;
  let unattemptedImprovedCount = 0;
  const subjectSet = new Set<string>();

  for (const r of summaryRows) {
    subjectSet.add(r.subject);
    const isNeedsPractice = r.status === "needs_practice";
    const isUnattempted = r.last_wrong_selected_option === null;

    if (isNeedsPractice) {
      needsPracticeCount += 1;
    } else {
      improvedCount += 1;
    }

    if (isUnattempted) {
      unattemptedCount += 1;
      if (isNeedsPractice) {
        unattemptedNeedsPracticeCount += 1;
      } else {
        unattemptedImprovedCount += 1;
      }
    } else {
      wrongCount += 1;
      if (isNeedsPractice) {
        incorrectNeedsPracticeCount += 1;
      } else {
        incorrectImprovedCount += 1;
      }
    }
  }

  return {
    items: rows.map((row) => ({
      mistakeItemId: row.mistake_item_id,
      questionId: row.question_id,
      status: row.status,
      wrongCount: row.wrong_count,
      lastWrongAt: row.last_wrong_at,
      lastCorrectAt: row.last_correct_at,
      lastAttemptId: row.last_attempt_id,
      updatedAt: row.updated_at,
      lastWrongSelectedOption: row.last_wrong_selected_option,
      missType:
        row.last_wrong_selected_option === null ? "unattempted" : "wrong",
      examId: row.exam_id,
      examTitle: row.exam_title,
      examCode: row.exam_code,
      stage: row.stage,
      examYear: row.exam_year,
      examSlug: row.exam_slug,
      qNo: row.q_no,
      subject: row.subject,
      topic: row.topic,
      marksPositive: row.marks_positive,
      marksNegative: row.marks_negative,
      hasImage: row.has_image === 1,
      imageUrl: row.image_url,
      imageDescription: row.image_description,
      marathi: parseQuestionLangJson(row.marathi_json),
      english: parseQuestionLangJson(row.english_json),
      correctOption: row.correct_option,
      isCanceled: row.is_canceled === 1,
      explanationMar: row.explanation_mar ?? null,
      explanationEn: row.explanation_en ?? null,
      explanationImageUrl: row.explanation_image_url ?? null,
      explanationImageAlt: row.explanation_image_alt ?? null,
    })),
    summary: {
      totalCount: summaryRows.length,
      needsPracticeCount,
      improvedCount,
      wrongCount,
      unattemptedCount,
      incorrectNeedsPracticeCount,
      incorrectImprovedCount,
      unattemptedNeedsPracticeCount,
      unattemptedImprovedCount,
      subjects: Array.from(subjectSet).sort((a, b) => a.localeCompare(b)),
    },
  };
}

/**
 * Snapshots a user's bookmarked or needs-practice questions into a Practice Mode
 * attempt (`attempt_kind = 'custom_practice'`, `mode = 'practice'`).
 *
 * Uses `config_snapshot_json.origin = 'bookmarks' | 'mistakes'` so the shared
 * attempt routes enforce `prep_bookmarks` / `prep_mistake_notebook` feature flags.
 */
export async function createStudyToolPracticeAttempt(
  db: D1DatabaseLike,
  userId: string,
  origin: "bookmarks" | "mistakes",
  options?: {
    subject?: string;
    missReason?: MistakeMissReasonFilter;
    includeImproved?: boolean;
    limit?: number;
    language?: AttemptLanguage;
  }
): Promise<{ attemptId: string; questionCount: number }> {
  const subjectFilter = options?.subject?.trim() ?? "";
  const limit = Math.min(Math.max(options?.limit ?? 50, 1), 100);
  const language: AttemptLanguage = options?.language === "en" ? "en" : "mr";

  interface PoolQuestionRow {
    id: string;
    exam_id: string;
    q_no: number;
    subject: string;
    topic: string | null;
    marks_positive: number;
    marks_negative: number;
    has_image: number;
    image_url: string | null;
    image_description: string | null;
    marathi_json: string;
    english_json: string;
    correct_option: number | null;
    is_canceled: number;
  }

  let selectedRows: PoolQuestionRow[] = [];

  if (origin === "bookmarks") {
    selectedRows = await queryAll<PoolQuestionRow>(
      db,
      `SELECT
         q.id, q.exam_id, q.q_no, q.subject, q.topic,
         q.marks_positive, q.marks_negative,
         q.has_image, q.image_url, q.image_description,
         q.marathi_json, q.english_json, q.correct_option, q.is_canceled
       FROM prep_bookmarks b
       INNER JOIN pyq_questions q ON q.id = b.question_id
       INNER JOIN pyq_exams e ON e.id = q.exam_id
       WHERE b.user_id = ?
         AND e.publication_status = 'published'
         AND q.is_canceled = 0
         AND (? = '' OR q.subject = ?)
       ORDER BY b.created_at DESC, q.q_no ASC
       LIMIT ?`,
      [userId, subjectFilter, subjectFilter, limit]
    );
  } else {
    const statusFilter = options?.includeImproved ? "all" : "needs_practice";
    const missReason: MistakeMissReasonFilter = options?.missReason ?? "all";
    selectedRows = await queryAll<PoolQuestionRow>(
      db,
      `WITH latest_wrong_events AS (
         SELECT
           question_id,
           selected_option,
           ROW_NUMBER() OVER (
             PARTITION BY question_id
             ORDER BY occurred_at DESC, rowid DESC
           ) AS rn
         FROM prep_mistake_events
         WHERE user_id = ?
           AND is_correct = 0
       )
       SELECT
         q.id, q.exam_id, q.q_no, q.subject, q.topic,
         q.marks_positive, q.marks_negative,
         q.has_image, q.image_url, q.image_description,
         q.marathi_json, q.english_json, q.correct_option, q.is_canceled
       FROM prep_mistake_items m
       INNER JOIN pyq_questions q ON q.id = m.question_id
       INNER JOIN pyq_exams e ON e.id = q.exam_id
       LEFT JOIN latest_wrong_events lwe
         ON lwe.question_id = m.question_id
        AND lwe.rn = 1
       WHERE m.user_id = ?
         AND e.publication_status = 'published'
         AND q.is_canceled = 0
         AND (? = 'all' OR m.status = ?)
         AND (? = '' OR q.subject = ?)
         AND (
           ? = 'all'
           OR (? = 'wrong' AND lwe.selected_option IS NOT NULL)
           OR (? = 'unattempted' AND lwe.selected_option IS NULL)
         )
       ORDER BY m.wrong_count DESC, m.updated_at DESC
       LIMIT ?`,
      [
        userId,
        userId,
        statusFilter,
        statusFilter,
        subjectFilter,
        subjectFilter,
        missReason,
        missReason,
        missReason,
        limit,
      ]
    );
  }

  if (selectedRows.length === 0) {
    throw new Error("NO_STUDY_QUESTIONS_FOUND");
  }

  const attemptId = crypto.randomUUID();
  const startedAt = toSqliteUtc();
  const title =
    origin === "bookmarks"
      ? subjectFilter
        ? `Bookmarked Practice — ${subjectFilter}`
        : "Bookmarked Questions Practice"
      : subjectFilter
        ? `Mistake Notebook Retry — ${subjectFilter}`
        : "Mistake Notebook Retry Drill";

  const configSnapshot = JSON.stringify({
    origin,
    exam_title: title,
    subject: subjectFilter || null,
    question_count: selectedRows.length,
  });

  const statements: D1PreparedStatementLike[] = [];

  statements.push(
    db
      .prepare(
        `INSERT INTO prep_attempts (
          id, user_id, attempt_kind, mode, source_exam_id, status, language,
          duration_seconds, started_at, deadline_at,
          total_questions, scored_questions, canceled_questions,
          unanswered_count, config_snapshot_json
        ) VALUES (?, ?, 'custom_practice', 'practice', NULL, 'in_progress', ?, NULL, ?, NULL, ?, ?, 0, ?, ?)`
      )
      .bind(
        attemptId,
        userId,
        language,
        startedAt,
        selectedRows.length,
        selectedRows.length,
        selectedRows.length,
        configSnapshot
      )
  );

  selectedRows.forEach((q, idx) => {
    const attemptQuestionId = `${attemptId}:${q.id}`;
    statements.push(
      db
        .prepare(
          `INSERT INTO prep_attempt_questions (
            id, attempt_id, source_question_id, source_exam_id,
            original_q_no, display_order, subject, topic,
            marks_positive, marks_negative,
            has_image, image_url, image_description,
            marathi_json, english_json, correct_option, is_canceled
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
        )
        .bind(
          attemptQuestionId,
          attemptId,
          q.id,
          q.exam_id,
          q.q_no,
          idx + 1,
          q.subject,
          q.topic,
          q.marks_positive,
          q.marks_negative,
          q.has_image,
          q.image_url,
          q.image_description,
          q.marathi_json,
          q.english_json,
          q.correct_option
        )
    );
  });

  const firstQuestionId = `${attemptId}:${selectedRows[0].id}`;
  statements.push(
    db
      .prepare(
        `INSERT INTO prep_attempt_answers (
          id, attempt_id, attempt_question_id, selected_option,
          is_visited, first_visited_at, is_marked_for_review,
          is_practice_submitted, client_revision
        ) VALUES (?, ?, ?, NULL, 1, ?, 0, 0, 0)`
      )
      .bind(`${attemptId}:ans:${firstQuestionId}`, attemptId, firstQuestionId, startedAt)
  );

  await runBatchChunked(db, statements);

  return { attemptId, questionCount: selectedRows.length };
}
