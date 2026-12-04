/**
 * @file customPracticeRepository.ts
 * @description
 * Cloudflare D1 persistence layer for Step 6B Custom PYQ Practice Builder.
 *
 * Locked Architectural Contracts:
 * - Practice Mode Only: `attempt_kind = 'custom_practice'`, `mode = 'practice'`,
 *   `source_exam_id = NULL`, `duration_seconds = NULL`, `deadline_at = NULL`.
 * - Published & Non-Cancelled Pool Gate: strictly joins `pyq_exams` with
 *   `publication_status = 'published'` and `pyq_questions` with `is_canceled = 0`,
 *   leveraging `idx_pyq_questions_custom_pool (exam_id, subject, is_canceled)`.
 * - Zero Answer-Key Leakage: `getCustomPracticeMetadata` never selects `correct_option`.
 * - Unseen-First Sampling: prioritizes questions not yet present in the user's
 *   non-discarded `prep_attempt_questions` rows.
 * - Concurrent Unfinished Cap (`MAX_ACTIVE_CUSTOM_ATTEMPTS = 4`):
 *   Enforces up to 4 active/paused builder custom attempts. Callers can either
 *   resume/discard an existing session, pass `autoDiscardOldest: true` after
 *   transparent prompt confirmation, or pass `replaceAttemptId` to Restart a
 *   specific unfinished session.
 */

import { queryAll, type D1DatabaseLike, type D1PreparedStatementLike } from "@/lib/cloudflare/d1";
import {
  AllocationValidationError,
  computeWaterFillAllocation,
  selectUnseenFirstQuestions,
  type WaterFillAllocationResult,
} from "@/features/prep/domain/customPracticeAllocator";
import {
  discardAttempt,
  type AttemptLanguage,
} from "@/features/prep/repositories/attemptRepository";

export const MAX_ACTIVE_CUSTOM_ATTEMPTS = 4;
export const MAX_CUSTOM_PRACTICE_QUESTIONS = 100;

export interface CustomPracticeExamGroupOption {
  examCode: string;
  stage: string;
}

export interface CustomPracticePoolCell {
  examCode: string;
  stage: string;
  examYear: number;
  subject: string;
  eligibleCount: number;
  unseenCount: number;
}

export interface PublicCustomPracticePoolCell {
  examCode: string;
  stage: string;
  examYear: number;
  subject: string;
  eligibleCount: number;
  unseenCount: null;
}

export interface PublicCustomPracticeMetadata {
  examGroups: CustomPracticeExamGroupOption[];
  years: number[];
  subjects: string[];
  cells: PublicCustomPracticePoolCell[];
  maxQuestionsPerSession: number;
}

export interface CustomPracticeSavedFilters {
  examCode: string | null;
  stage: string | null;
  years: number[];
  subjects: string[];
  requestedCount: number;
}

export interface ActiveCustomAttemptSummary {
  id: string;
  title: string;
  status: "in_progress" | "paused";
  language: AttemptLanguage;
  totalQuestions: number;
  answeredCount: number;
  createdAt: string;
  updatedAt: string;
  filters: CustomPracticeSavedFilters | null;
}

export interface CustomPracticeMetadata {
  examGroups: CustomPracticeExamGroupOption[];
  years: number[];
  subjects: string[];
  cells: CustomPracticePoolCell[];
  activeAttempts: ActiveCustomAttemptSummary[];
  maxActiveAttempts: number;
  maxQuestionsPerSession: number;
}

export interface CreateCustomPracticeInput {
  examCode?: string | null;
  stage?: string | null;
  years?: number[];
  subjects?: string[];
  requestedCount: number;
  language?: AttemptLanguage;
  /** When true and user is at 4/4 active sessions, discards the oldest unfinished custom attempt first */
  autoDiscardOldest?: boolean;
  /** When set, discards this specific owned unfinished custom attempt and creates the replacement */
  replaceAttemptId?: string;
}

export class CustomPracticeError extends Error {
  readonly code:
    | "CUSTOM_ATTEMPT_CAP_REACHED"
    | "INVALID_COUNT"
    | "NO_SUBJECTS"
    | "INSUFFICIENT_POOL"
    | "REPLACE_ATTEMPT_NOT_FOUND";
  readonly details?: Record<string, unknown>;

  constructor(
    code: CustomPracticeError["code"],
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.code = code;
    this.details = details;
  }
}

interface RawPoolQuestionRow {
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
  is_seen: number;
}

function toSqliteUtc(ms = Date.now()): string {
  return new Date(ms).toISOString().replace("T", " ").slice(0, 19);
}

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

function parseSavedConfig(raw: string | null): {
  title: string;
  filters: CustomPracticeSavedFilters | null;
} {
  if (!raw) {
    return { title: "Custom PYQ Practice", filters: null };
  }
  try {
    const parsed = JSON.parse(raw) as {
      exam_title?: unknown;
      filters?: Partial<CustomPracticeSavedFilters>;
    };
    const title =
      typeof parsed.exam_title === "string" && parsed.exam_title.trim()
        ? parsed.exam_title
        : "Custom PYQ Practice";
    const f = parsed.filters;
    const filters: CustomPracticeSavedFilters | null =
      f && Array.isArray(f.years) && Array.isArray(f.subjects)
        ? {
            examCode: typeof f.examCode === "string" ? f.examCode : null,
            stage: typeof f.stage === "string" ? f.stage : null,
            years: f.years.filter((y): y is number => typeof y === "number"),
            subjects: f.subjects.filter(
              (s): s is string => typeof s === "string"
            ),
            requestedCount:
              typeof f.requestedCount === "number" ? f.requestedCount : 20,
          }
        : null;
    return { title, filters };
  } catch {
    return { title: "Custom PYQ Practice", filters: null };
  }
}

/**
 * Lists unfinished (`in_progress` / `paused`) Custom PYQ Practice Builder attempts
 * ordered oldest-first so index `[0]` is always the candidate for `autoDiscardOldest`.
 *
 * Bookmark and Mistake Notebook drills store `origin: 'bookmarks' | 'mistakes'`
 * and are excluded from the builder's 4-attempt cap.
 */
export async function listActiveCustomAttempts(
  db: D1DatabaseLike,
  userId: string
): Promise<ActiveCustomAttemptSummary[]> {
  const rows = await queryAll<{
    id: string;
    status: "in_progress" | "paused";
    language: AttemptLanguage;
    total_questions: number;
    answered_count: number;
    config_snapshot_json: string | null;
    created_at: string;
    updated_at: string;
  }>(
    db,
    `SELECT
       a.id,
       a.status,
       a.language,
       a.total_questions,
       (
         SELECT COUNT(*)
         FROM prep_attempt_answers aa
         WHERE aa.attempt_id = a.id
           AND aa.selected_option IS NOT NULL
       ) AS answered_count,
       a.config_snapshot_json,
       a.created_at,
       a.updated_at
     FROM prep_attempts a
     WHERE a.user_id = ?
       AND a.attempt_kind = 'custom_practice'
       AND a.status IN ('in_progress', 'paused')
       AND (
         a.config_snapshot_json IS NULL
         OR COALESCE(json_extract(a.config_snapshot_json, '$.origin'), 'custom_builder') = 'custom_builder'
       )
     ORDER BY a.created_at ASC, a.rowid ASC`,
    [userId]
  );

  return rows.map((row) => {
    const parsed = parseSavedConfig(row.config_snapshot_json);
    return {
      id: row.id,
      title: parsed.title,
      status: row.status,
      language: row.language,
      totalQuestions: row.total_questions,
      answeredCount: Number(row.answered_count ?? 0),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      filters: parsed.filters,
    };
  });
}

function buildCustomPracticeMatrix<
  TRow extends {
    exam_code: string;
    stage: string;
    exam_year: number;
    subject: string;
    eligible_count: number;
  },
  TCell,
>(
  rawCells: TRow[],
  mapCell: (row: TRow) => TCell
): {
  examGroups: CustomPracticeExamGroupOption[];
  years: number[];
  subjects: string[];
  cells: TCell[];
} {
  const groupMap = new Map<string, CustomPracticeExamGroupOption>();
  const yearSet = new Set<number>();
  const subjectSet = new Set<string>();
  const cells: TCell[] = [];

  for (const row of rawCells) {
    const groupKey = `${row.exam_code}::${row.stage}`;
    if (!groupMap.has(groupKey)) {
      groupMap.set(groupKey, {
        examCode: row.exam_code,
        stage: row.stage,
      });
    }
    yearSet.add(row.exam_year);
    subjectSet.add(row.subject);
    cells.push(mapCell(row));
  }

  return {
    examGroups: Array.from(groupMap.values()).sort((a, b) =>
      `${a.examCode}:${a.stage}`.localeCompare(`${b.examCode}:${b.stage}`)
    ),
    years: Array.from(yearSet).sort((a, b) => b - a),
    subjects: Array.from(subjectSet).sort((a, b) => a.localeCompare(b)),
    cells,
  };
}

/**
 * Returns public, cache-safe Custom PYQ Practice filter counts (without user-specific
 * unseen counts or active attempts) for homepage ISR rendering.
 * Never selects `correct_option`.
 */
export async function getPublicCustomPracticeMetadata(
  db: D1DatabaseLike
): Promise<PublicCustomPracticeMetadata> {
  const rawCells = await queryAll<{
    exam_code: string;
    stage: string;
    exam_year: number;
    subject: string;
    eligible_count: number;
  }>(
    db,
    `SELECT
       e.exam_code,
       e.stage,
       e.exam_year,
       q.subject,
       COUNT(*) AS eligible_count
     FROM pyq_questions q
     INNER JOIN pyq_exams e ON e.id = q.exam_id
     WHERE e.publication_status = 'published'
       AND q.is_canceled = 0
     GROUP BY e.exam_code, e.stage, e.exam_year, q.subject
     ORDER BY e.exam_year DESC, q.subject ASC`
  );

  const matrix = buildCustomPracticeMatrix(rawCells, (row) => ({
    examCode: row.exam_code,
    stage: row.stage,
    examYear: row.exam_year,
    subject: row.subject,
    eligibleCount: Number(row.eligible_count ?? 0),
    unseenCount: null,
  }));

  return {
    ...matrix,
    maxQuestionsPerSession: MAX_CUSTOM_PRACTICE_QUESTIONS,
  };
}

/**
 * Returns the complete Custom PYQ Practice filter matrix + active sessions in a
 * single server call so client filter changes need zero extra API round-trips.
 * Never selects `correct_option`.
 */
export async function getCustomPracticeMetadata(
  db: D1DatabaseLike,
  userId: string
): Promise<CustomPracticeMetadata> {
  const rawCells = await queryAll<{
    exam_code: string;
    stage: string;
    exam_year: number;
    subject: string;
    eligible_count: number;
    unseen_count: number;
  }>(
    db,
    `SELECT
       e.exam_code,
       e.stage,
       e.exam_year,
       q.subject,
       COUNT(*) AS eligible_count,
       SUM(
         CASE
           WHEN EXISTS (
             SELECT 1
             FROM prep_attempt_questions aq
             INNER JOIN prep_attempts a ON a.id = aq.attempt_id
             WHERE a.user_id = ?
               AND a.status != 'discarded'
               AND aq.source_question_id = q.id
           ) THEN 0
           ELSE 1
         END
       ) AS unseen_count
     FROM pyq_questions q
     INNER JOIN pyq_exams e ON e.id = q.exam_id
     WHERE e.publication_status = 'published'
       AND q.is_canceled = 0
     GROUP BY e.exam_code, e.stage, e.exam_year, q.subject
     ORDER BY e.exam_year DESC, q.subject ASC`,
    [userId]
  );

  const matrix = buildCustomPracticeMatrix(rawCells, (row) => ({
    examCode: row.exam_code,
    stage: row.stage,
    examYear: row.exam_year,
    subject: row.subject,
    eligibleCount: Number(row.eligible_count ?? 0),
    unseenCount: Number(row.unseen_count ?? 0),
  }));

  const activeAttempts = await listActiveCustomAttempts(db, userId);

  return {
    ...matrix,
    activeAttempts,
    maxActiveAttempts: MAX_ACTIVE_CUSTOM_ATTEMPTS,
    maxQuestionsPerSession: MAX_CUSTOM_PRACTICE_QUESTIONS,
  };
}

/**
 * Validates filters, enforces the 4-session cap (or handles `replaceAttemptId` /
 * `autoDiscardOldest`), samples unseen-first via water-filling equal allocation,
 * and atomically snapshots the Practice Mode attempt into D1.
 */
export async function createCustomPracticeAttempt(
  db: D1DatabaseLike,
  userId: string,
  input: CreateCustomPracticeInput,
  rng: () => number = Math.random
): Promise<{
  attemptId: string;
  discardedAttemptId: string | null;
  allocation: WaterFillAllocationResult;
}> {
  const requestedCount = Math.floor(input.requestedCount);
  if (
    !Number.isInteger(requestedCount) ||
    requestedCount < 1 ||
    requestedCount > MAX_CUSTOM_PRACTICE_QUESTIONS
  ) {
    throw new CustomPracticeError(
      "INVALID_COUNT",
      `Question count must be between 1 and ${MAX_CUSTOM_PRACTICE_QUESTIONS}.`
    );
  }

  const activeAttempts = await listActiveCustomAttempts(db, userId);
  let discardedAttemptId: string | null = null;

  if (input.replaceAttemptId) {
    const owned = activeAttempts.find((a) => a.id === input.replaceAttemptId);
    if (!owned) {
      throw new CustomPracticeError(
        "REPLACE_ATTEMPT_NOT_FOUND",
        "Target unfinished custom attempt was not found."
      );
    }
    await discardAttempt(db, userId, owned.id);
    discardedAttemptId = owned.id;
  } else if (activeAttempts.length >= MAX_ACTIVE_CUSTOM_ATTEMPTS) {
    if (!input.autoDiscardOldest) {
      throw new CustomPracticeError(
        "CUSTOM_ATTEMPT_CAP_REACHED",
        `You already have ${MAX_ACTIVE_CUSTOM_ATTEMPTS} unfinished Custom Practice sessions.`,
        {
          activeAttempts,
          maxActiveAttempts: MAX_ACTIVE_CUSTOM_ATTEMPTS,
        }
      );
    }
    const oldest = activeAttempts[0]!;
    await discardAttempt(db, userId, oldest.id);
    discardedAttemptId = oldest.id;
  }

  // Build parameterized filter query over published, non-cancelled questions
  const whereClauses: string[] = [
    "e.publication_status = 'published'",
    "q.is_canceled = 0",
  ];
  const params: unknown[] = [userId];

  const examCode = input.examCode?.trim() || null;
  const stage = input.stage?.trim() || null;
  const years = Array.from(
    new Set((input.years ?? []).filter((y) => Number.isInteger(y)))
  );
  const subjects = Array.from(
    new Set(
      (input.subjects ?? []).map((s) => s.trim()).filter((s) => s.length > 0)
    )
  );

  if (examCode) {
    whereClauses.push("e.exam_code = ?");
    params.push(examCode);
  }
  if (stage) {
    whereClauses.push("e.stage = ?");
    params.push(stage);
  }
  if (years.length > 0) {
    whereClauses.push(`e.exam_year IN (${years.map(() => "?").join(", ")})`);
    params.push(...years);
  }
  if (subjects.length > 0) {
    whereClauses.push(`q.subject IN (${subjects.map(() => "?").join(", ")})`);
    params.push(...subjects);
  }

  const eligibleRows = await queryAll<RawPoolQuestionRow>(
    db,
    `SELECT
       q.id,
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
       CASE
         WHEN EXISTS (
           SELECT 1
           FROM prep_attempt_questions aq
           INNER JOIN prep_attempts a ON a.id = aq.attempt_id
           WHERE a.user_id = ?
             AND a.status != 'discarded'
             AND aq.source_question_id = q.id
         ) THEN 1
         ELSE 0
       END AS is_seen
     FROM pyq_questions q
     INNER JOIN pyq_exams e ON e.id = q.exam_id
     WHERE ${whereClauses.join(" AND ")}`,
    params
  );

  // Group eligible rows by subject
  const bySubject = new Map<string, Array<RawPoolQuestionRow & { isSeen: boolean }>>();
  for (const row of eligibleRows) {
    const list = bySubject.get(row.subject) ?? [];
    list.push({ ...row, isSeen: row.is_seen === 1 });
    bySubject.set(row.subject, list);
  }

  const subjectPools = Array.from(bySubject.entries()).map(([subject, list]) => ({
    subject,
    available: list.length,
  }));

  let allocation: WaterFillAllocationResult;
  try {
    allocation = computeWaterFillAllocation(subjectPools, requestedCount);
  } catch (err) {
    if (err instanceof AllocationValidationError) {
      throw new CustomPracticeError(err.code, err.message);
    }
    throw err;
  }

  // Sample unseen-first within each subject according to water-filled quotas
  const selectedQuestions: RawPoolQuestionRow[] = [];
  for (const item of allocation.perSubject) {
    const pool = bySubject.get(item.subject) ?? [];
    const picked = selectUnseenFirstQuestions(pool, item.allocated, rng);
    selectedQuestions.push(...picked);
  }

  const attemptId = crypto.randomUUID();
  const language: AttemptLanguage = input.language === "en" ? "en" : "mr";
  const startedAt = toSqliteUtc();

  const subjectSummaryLabel =
    allocation.perSubject.length <= 2
      ? allocation.perSubject.map((s) => s.subject).join(", ")
      : `${allocation.perSubject[0]!.subject}, ${allocation.perSubject[1]!.subject} +${allocation.perSubject.length - 2}`;

  const title = `Custom Practice (${selectedQuestions.length} Qs) — ${subjectSummaryLabel}`;

  const configSnapshot = JSON.stringify({
    origin: "custom_builder",
    exam_title: title,
    filters: {
      examCode,
      stage,
      years,
      subjects,
      requestedCount,
    } satisfies CustomPracticeSavedFilters,
    allocation: allocation.perSubject,
    has_shortfall_spillover: allocation.hasShortfallSpillover,
  });

  const statements: D1PreparedStatementLike[] = [];

  // Practice Mode only: duration_seconds = NULL, deadline_at = NULL, source_exam_id = NULL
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
        selectedQuestions.length,
        selectedQuestions.length,
        selectedQuestions.length,
        configSnapshot
      )
  );

  selectedQuestions.forEach((q, idx) => {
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

  const firstQuestionId = `${attemptId}:${selectedQuestions[0]!.id}`;
  statements.push(
    db
      .prepare(
        `INSERT INTO prep_attempt_answers (
          id, attempt_id, attempt_question_id, selected_option,
          is_visited, first_visited_at, is_marked_for_review,
          is_practice_submitted, client_revision
        ) VALUES (?, ?, ?, NULL, 1, ?, 0, 0, 0)`
      )
      .bind(
        `${attemptId}:ans:${firstQuestionId}`,
        attemptId,
        firstQuestionId,
        startedAt
      )
  );

  await runBatchChunked(db, statements);

  return {
    attemptId,
    discardedAttemptId,
    allocation,
  };
}
