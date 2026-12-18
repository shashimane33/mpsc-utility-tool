import {
  queryAll,
  queryFirst,
  type D1DatabaseLike,
  type D1PreparedStatementLike,
} from "@/lib/cloudflare/d1";
import {
  scoreAttemptQuestions,
  type AttemptScoreSummary,
} from "@/features/prep/domain/attemptScoring";
import {
  buildMistakeOutcomeStatements,
  recordMistakeOutcomesBatch,
  type MistakeOutcomeInput,
} from "@/features/prep/repositories/studyToolsRepository";

export type AttemptKind = "official_paper" | "custom_practice" | "guest_sample";
export type AttemptMode = "exam" | "practice";
export type AttemptStatus =
  | "in_progress"
  | "paused"
  | "submitted"
  | "auto_submitted"
  | "discarded";
export type AttemptLanguage = "mr" | "en";

export interface AttemptRow {
  id: string;
  user_id: string;
  attempt_kind: AttemptKind;
  mode: AttemptMode;
  source_exam_id: string | null;
  status: AttemptStatus;
  language: AttemptLanguage;
  duration_seconds: number | null;
  started_at: string;
  deadline_at: string | null;
  paused_at: string | null;
  paused_remaining_seconds: number | null;
  submitted_at: string | null;
  active_time_seconds: number;
  total_questions: number;
  scored_questions: number;
  canceled_questions: number;
  answered_count: number;
  correct_count: number;
  incorrect_count: number;
  unanswered_count: number;
  marks_obtained: number | null;
  marks_maximum: number | null;
  accuracy_percent: number | null;
  subject_summary_json: string | null;
  config_snapshot_json: string | null;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface AttemptQuestionWithAnswerRow {
  attempt_question_id: string;
  attempt_id: string;
  source_question_id: string;
  source_exam_id: string;
  original_q_no: number;
  display_order: number;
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
  explanation_mar?: string | null;
  explanation_en?: string | null;
  explanation_image_url?: string | null;
  explanation_image_alt?: string | null;
  // Joined from prep_attempt_answers (nullable if never touched)
  selected_option: number | null;
  is_visited: number;
  first_visited_at: string | null;
  is_marked_for_review: number;
  is_practice_submitted: number;
  client_revision: number;
}

export interface AnswerUpsertInput {
  attemptQuestionId: string;
  selectedOption: number | null;
  isVisited: boolean;
  isMarkedForReview: boolean;
  isPracticeSubmitted?: boolean;
  clientRevision: number;
  idempotencyKey?: string;
}

function parseSqliteUtcMs(raw: string | null): number | null {
  if (!raw) return null;
  const iso = raw.includes("T") ? raw : `${raw.replace(" ", "T")}Z`;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : ms;
}

function toSqliteUtc(ms: number): string {
  return new Date(ms).toISOString().replace("T", " ").slice(0, 19);
}

async function runBatch(
  db: D1DatabaseLike,
  statements: D1PreparedStatementLike[]
): Promise<void> {
  if (statements.length === 0) return;
  if (typeof db.batch === "function") {
    await db.batch(statements);
    return;
  }
  for (const stmt of statements) {
    await stmt.run();
  }
}

export function computeRemainingSeconds(
  attempt: Pick<
    AttemptRow,
    "status" | "duration_seconds" | "deadline_at" | "paused_remaining_seconds"
  >,
  nowMs = Date.now()
): number | null {
  if (attempt.duration_seconds === null) return null;
  if (attempt.status === "paused") {
    return Math.max(0, attempt.paused_remaining_seconds ?? 0);
  }
  if (attempt.status === "in_progress" && attempt.deadline_at) {
    const deadlineMs = parseSqliteUtcMs(attempt.deadline_at);
    if (deadlineMs === null) return 0;
    return Math.max(0, Math.ceil((deadlineMs - nowMs) / 1000));
  }
  return 0;
}

export async function findActiveOfficialAttempt(
  db: D1DatabaseLike,
  userId: string,
  examId: string,
  mode: AttemptMode
): Promise<AttemptRow | null> {
  return queryFirst<AttemptRow>(
    db,
    `SELECT *
     FROM prep_attempts
     WHERE user_id = ?
       AND attempt_kind = 'official_paper'
       AND source_exam_id = ?
       AND mode = ?
       AND status IN ('in_progress', 'paused')
     LIMIT 1`,
    [userId, examId, mode]
  );
}

export async function createOfficialAttempt(
  db: D1DatabaseLike,
  userId: string,
  examId: string,
  mode: AttemptMode,
  options?: { discardExisting?: boolean; language?: AttemptLanguage }
): Promise<{ attemptId: string; resumed: boolean }> {
  const existing = await findActiveOfficialAttempt(db, userId, examId, mode);
  const nowCheckMs = Date.now();

  if (existing) {
    if (!options?.discardExisting) {
      return { attemptId: existing.id, resumed: true };
    }

    // Double-tap guard: if a brand-new untouched attempt was just created (< 3s), reuse it
    const createdMs = parseSqliteUtcMs(existing.created_at);
    if (
      existing.status === "in_progress" &&
      existing.version === 1 &&
      createdMs !== null &&
      nowCheckMs - createdMs >= 0 &&
      nowCheckMs - createdMs < 3_000
    ) {
      return { attemptId: existing.id, resumed: true };
    }

    await discardAttempt(db, userId, existing.id);
  }

  const exam = await queryFirst<{
    id: string;
    title: string;
    duration_minutes: number;
    marks_positive_default: number;
    marks_negative_default: number;
  }>(
    db,
    `SELECT id, title, duration_minutes, marks_positive_default, marks_negative_default
     FROM pyq_exams
     WHERE id = ? AND publication_status = 'published'
     LIMIT 1`,
    [examId]
  );

  if (!exam) {
    throw new Error("PUBLISHED_EXAM_NOT_FOUND");
  }

  const stats = await queryFirst<{ total: number; canceled: number }>(
    db,
    `SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN is_canceled = 1 THEN 1 ELSE 0 END) AS canceled
     FROM pyq_questions
     WHERE exam_id = ?`,
    [examId]
  );

  const totalQuestions = Number(stats?.total ?? 0);
  const canceledQuestions = Number(stats?.canceled ?? 0);
  if (totalQuestions === 0) {
    throw new Error("EXAM_HAS_NO_QUESTIONS");
  }

  const attemptId = crypto.randomUUID();
  const language: AttemptLanguage = options?.language ?? "mr";
  const nowMs = Date.now();
  const startedAt = toSqliteUtc(nowMs);
  const durationSeconds = mode === "exam" ? exam.duration_minutes * 60 : null;
  const deadlineAt =
    durationSeconds !== null ? toSqliteUtc(nowMs + durationSeconds * 1000) : null;

  const configSnapshot = JSON.stringify({
    exam_title: exam.title,
    duration_minutes: exam.duration_minutes,
    marks_positive_default: exam.marks_positive_default,
    marks_negative_default: exam.marks_negative_default,
  });

  try {
    await db
      .prepare(
        `INSERT INTO prep_attempts (
          id, user_id, attempt_kind, mode, source_exam_id, status, language,
          duration_seconds, started_at, deadline_at,
          total_questions, scored_questions, canceled_questions,
          unanswered_count, config_snapshot_json
        ) VALUES (?, ?, 'official_paper', ?, ?, 'in_progress', ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        attemptId,
        userId,
        mode,
        exam.id,
        language,
        durationSeconds,
        startedAt,
        deadlineAt,
        totalQuestions,
        totalQuestions - canceledQuestions,
        canceledQuestions,
        totalQuestions - canceledQuestions,
        configSnapshot
      )
      .run();
  } catch (err) {
    // Handle concurrent slow-4G double-tap hitting uq_prep_attempts_active_official
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("UNIQUE") || msg.includes("constraint")) {
      const winner = await findActiveOfficialAttempt(db, userId, exam.id, mode);
      if (winner) {
        return { attemptId: winner.id, resumed: true };
      }
    }
    throw err;
  }

  // Single atomic snapshot of all questions from pyq_questions into prep_attempt_questions
  await db
    .prepare(
      `INSERT INTO prep_attempt_questions (
        id, attempt_id, source_question_id, source_exam_id,
        original_q_no, display_order, subject, topic,
        marks_positive, marks_negative,
        has_image, image_url, image_description,
        marathi_json, english_json, correct_option, is_canceled
      )
      SELECT
        ? || ':' || q.id,
        ?,
        q.id,
        q.exam_id,
        q.q_no,
        ROW_NUMBER() OVER (ORDER BY q.q_no ASC),
        q.subject,
        NULL,
        ?,
        ?,
        q.has_image,
        q.image_url,
        NULL,
        q.marathi_json,
        q.english_json,
        q.correct_option,
        q.is_canceled
      FROM pyq_questions q
      WHERE q.exam_id = ?
      ORDER BY q.q_no ASC`
    )
    .bind(
      attemptId,
      attemptId,
      exam.marks_positive_default,
      exam.marks_negative_default,
      exam.id
    )
    .run();

  // Mark question #1 as visited immediately
  await db
    .prepare(
      `INSERT INTO prep_attempt_answers (
        id, attempt_id, attempt_question_id, selected_option,
        is_visited, first_visited_at, is_marked_for_review,
        is_practice_submitted, client_revision
      )
      SELECT
        ? || ':ans:' || aq.id,
        ?,
        aq.id,
        NULL,
        1,
        ?,
        0,
        0,
        0
      FROM prep_attempt_questions aq
      WHERE aq.attempt_id = ? AND aq.display_order = 1
      LIMIT 1`
    )
    .bind(attemptId, attemptId, startedAt, attemptId)
    .run();

  return { attemptId, resumed: false };
}

export async function getAttemptRowByUser(
  db: D1DatabaseLike,
  userId: string,
  attemptId: string
): Promise<AttemptRow | null> {
  return queryFirst<AttemptRow>(
    db,
    `SELECT *
     FROM prep_attempts
     WHERE id = ? AND user_id = ?
     LIMIT 1`,
    [attemptId, userId]
  );
}

export async function getAttemptHeaderByUser(
  db: D1DatabaseLike,
  userId: string,
  attemptId: string
): Promise<Pick<
  AttemptRow,
  "id" | "user_id" | "attempt_kind" | "mode" | "status" | "config_snapshot_json"
> | null> {
  return queryFirst<
    Pick<
      AttemptRow,
      "id" | "user_id" | "attempt_kind" | "mode" | "status" | "config_snapshot_json"
    >
  >(
    db,
    `SELECT id, user_id, attempt_kind, mode, status, config_snapshot_json
     FROM prep_attempts
     WHERE id = ? AND user_id = ?
     LIMIT 1`,
    [attemptId, userId]
  );
}

export async function getAttemptWithQuestions(
  db: D1DatabaseLike,
  userId: string,
  attemptId: string
): Promise<{
  attempt: AttemptRow;
  questions: AttemptQuestionWithAnswerRow[];
} | null> {
  const attempt = await queryFirst<AttemptRow>(
    db,
    `SELECT * FROM prep_attempts WHERE id = ? AND user_id = ? LIMIT 1`,
    [attemptId, userId]
  );

  if (!attempt) {
    return null;
  }

  // Strictly exclude explanation_* columns during active Exam Mode attempts
  const includeExplanations =
    attempt.mode === "practice" ||
    attempt.status === "submitted" ||
    attempt.status === "auto_submitted";

  const questions = await queryAll<AttemptQuestionWithAnswerRow>(
    db,
    includeExplanations
      ? `SELECT
           aq.id AS attempt_question_id,
           aq.attempt_id,
           aq.source_question_id,
           aq.source_exam_id,
           aq.original_q_no,
           aq.display_order,
           aq.subject,
           aq.topic,
           aq.marks_positive,
           aq.marks_negative,
           aq.has_image,
           aq.image_url,
           aq.image_description,
           aq.marathi_json,
           aq.english_json,
           aq.correct_option,
           aq.is_canceled,
           q.explanation_mar,
           q.explanation_en,
           q.explanation_image_url,
           q.explanation_image_alt,
           aa.selected_option,
           COALESCE(aa.is_visited, 0) AS is_visited,
           aa.first_visited_at,
           COALESCE(aa.is_marked_for_review, 0) AS is_marked_for_review,
           COALESCE(aa.is_practice_submitted, 0) AS is_practice_submitted,
           COALESCE(aa.client_revision, 0) AS client_revision
         FROM prep_attempt_questions aq
         LEFT JOIN pyq_questions q
           ON q.id = aq.source_question_id
         LEFT JOIN prep_attempt_answers aa
           ON aa.attempt_id = aq.attempt_id
          AND aa.attempt_question_id = aq.id
         WHERE aq.attempt_id = ?
         ORDER BY aq.display_order ASC`
      : `SELECT
           aq.id AS attempt_question_id,
           aq.attempt_id,
           aq.source_question_id,
           aq.source_exam_id,
           aq.original_q_no,
           aq.display_order,
           aq.subject,
           aq.topic,
           aq.marks_positive,
           aq.marks_negative,
           aq.has_image,
           aq.image_url,
           aq.image_description,
           aq.marathi_json,
           aq.english_json,
           aq.correct_option,
           aq.is_canceled,
           aa.selected_option,
           COALESCE(aa.is_visited, 0) AS is_visited,
           aa.first_visited_at,
           COALESCE(aa.is_marked_for_review, 0) AS is_marked_for_review,
           COALESCE(aa.is_practice_submitted, 0) AS is_practice_submitted,
           COALESCE(aa.client_revision, 0) AS client_revision
         FROM prep_attempt_questions aq
         LEFT JOIN prep_attempt_answers aa
           ON aa.attempt_id = aq.attempt_id
          AND aa.attempt_question_id = aq.id
         WHERE aq.attempt_id = ?
         ORDER BY aq.display_order ASC`,
    [attemptId]
  );

  return { attempt, questions };
}

function buildAnswerUpsertStatement(
  db: D1DatabaseLike,
  attemptId: string,
  item: AnswerUpsertInput,
  nowStr: string
): D1PreparedStatementLike {
  const answerId = `${attemptId}:ans:${item.attemptQuestionId}`;
  return db
    .prepare(
      `INSERT INTO prep_attempt_answers (
        id, attempt_id, attempt_question_id, selected_option,
        is_visited, first_visited_at, is_marked_for_review,
        is_practice_submitted, client_revision, idempotency_key,
        saved_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(attempt_id, attempt_question_id) DO UPDATE SET
        selected_option = excluded.selected_option,
        is_visited = MAX(prep_attempt_answers.is_visited, excluded.is_visited),
        first_visited_at = COALESCE(prep_attempt_answers.first_visited_at, excluded.first_visited_at),
        is_marked_for_review = excluded.is_marked_for_review,
        is_practice_submitted = MAX(prep_attempt_answers.is_practice_submitted, excluded.is_practice_submitted),
        client_revision = excluded.client_revision,
        idempotency_key = COALESCE(excluded.idempotency_key, prep_attempt_answers.idempotency_key),
        saved_at = excluded.saved_at,
        updated_at = excluded.updated_at
      WHERE excluded.client_revision >= prep_attempt_answers.client_revision`
    )
    .bind(
      answerId,
      attemptId,
      item.attemptQuestionId,
      item.selectedOption,
      item.isVisited ? 1 : 0,
      item.isVisited ? nowStr : null,
      item.isMarkedForReview ? 1 : 0,
      item.isPracticeSubmitted ? 1 : 0,
      item.clientRevision,
      item.idempotencyKey ?? null,
      nowStr,
      nowStr
    );
}

export async function upsertAttemptAnswersBatch(
  db: D1DatabaseLike,
  userId: string,
  attemptId: string,
  payload: {
    language?: AttemptLanguage;
    answers: AnswerUpsertInput[];
    existingAttempt?: AttemptRow;
  }
): Promise<{ updated: boolean; version: number } | null> {
  const attempt =
    payload.existingAttempt ??
    (await queryFirst<AttemptRow>(
      db,
      `SELECT * FROM prep_attempts WHERE id = ? AND user_id = ? LIMIT 1`,
      [attemptId, userId]
    ));

  if (!attempt || (attempt.status !== "in_progress" && attempt.status !== "paused")) {
    return null;
  }

  const nowStr = toSqliteUtc(Date.now());
  const statements: D1PreparedStatementLike[] = payload.answers.map((item) =>
    buildAnswerUpsertStatement(db, attemptId, item, nowStr)
  );

  const languageChanged =
    payload.language !== undefined && payload.language !== attempt.language;
  let nextVersion = attempt.version;
  if (languageChanged) {
    nextVersion = attempt.version + 1;
    statements.push(
      db
        .prepare(
          `UPDATE prep_attempts
           SET language = ?,
               version = ?,
               updated_at = ?
           WHERE id = ? AND user_id = ?`
        )
        .bind(payload.language, nextVersion, nowStr, attemptId, userId)
    );
  }

  if (statements.length === 0) {
    return { updated: false, version: attempt.version };
  }

  await runBatch(db, statements);
  return { updated: true, version: nextVersion };
}

export interface PauseResumeOptions {
  nowMs?: number;
  clientRemainingSeconds?: number | null;
  existingAttempt?: AttemptRow;
}

export async function pauseAttempt(
  db: D1DatabaseLike,
  userId: string,
  attemptId: string,
  options?: number | PauseResumeOptions
): Promise<AttemptRow | null> {
  const opts: PauseResumeOptions =
    typeof options === "number" ? { nowMs: options } : (options ?? {});
  const nowMs = opts.nowMs ?? Date.now();

  const attempt =
    opts.existingAttempt ??
    (await queryFirst<AttemptRow>(
      db,
      `SELECT * FROM prep_attempts WHERE id = ? AND user_id = ? LIMIT 1`,
      [attemptId, userId]
    ));

  if (!attempt || attempt.status !== "in_progress") {
    return null;
  }

  const nowStr = toSqliteUtc(nowMs);
  const serverRemaining = computeRemainingSeconds(attempt, nowMs);
  let remaining = serverRemaining;
  if (
    attempt.duration_seconds !== null &&
    typeof opts.clientRemainingSeconds === "number" &&
    Number.isFinite(opts.clientRemainingSeconds)
  ) {
    const maxAllowed = Math.max(
      0,
      attempt.duration_seconds - attempt.active_time_seconds
    );
    remaining = Math.min(
      maxAllowed,
      Math.max(0, Math.floor(opts.clientRemainingSeconds))
    );
  }

  const elapsedFromDuration =
    attempt.duration_seconds !== null && remaining !== null
      ? Math.max(0, attempt.duration_seconds - remaining)
      : attempt.active_time_seconds;

  await db
    .prepare(
      `UPDATE prep_attempts
       SET status = 'paused',
           paused_at = ?,
           paused_remaining_seconds = ?,
           deadline_at = NULL,
           active_time_seconds = MAX(active_time_seconds, ?),
           version = version + 1,
           updated_at = ?
       WHERE id = ? AND user_id = ? AND status = 'in_progress'`
    )
    .bind(nowStr, remaining, elapsedFromDuration, nowStr, attemptId, userId)
    .run();

  return queryFirst<AttemptRow>(
    db,
    `SELECT * FROM prep_attempts WHERE id = ? AND user_id = ? LIMIT 1`,
    [attemptId, userId]
  );
}

export async function resumeAttempt(
  db: D1DatabaseLike,
  userId: string,
  attemptId: string,
  options?: number | PauseResumeOptions
): Promise<AttemptRow | null> {
  const opts: PauseResumeOptions =
    typeof options === "number" ? { nowMs: options } : (options ?? {});
  const nowMs = opts.nowMs ?? Date.now();

  const attempt =
    opts.existingAttempt ??
    (await queryFirst<AttemptRow>(
      db,
      `SELECT * FROM prep_attempts WHERE id = ? AND user_id = ? LIMIT 1`,
      [attemptId, userId]
    ));

  const hasClientRemaining =
    typeof opts.clientRemainingSeconds === "number" &&
    Number.isFinite(opts.clientRemainingSeconds);

  const canResumeFromPaused = attempt?.status === "paused";
  const canResumeAutoPausedExam =
    attempt?.status === "in_progress" &&
    attempt.mode === "exam" &&
    hasClientRemaining;

  if (!attempt || (!canResumeFromPaused && !canResumeAutoPausedExam)) {
    return null;
  }

  const nowStr = toSqliteUtc(nowMs);
  const serverMaxRemaining =
    attempt.status === "paused"
      ? attempt.paused_remaining_seconds
      : attempt.duration_seconds !== null
        ? Math.max(0, attempt.duration_seconds - attempt.active_time_seconds)
        : null;

  let effectiveRemaining = serverMaxRemaining;
  if (serverMaxRemaining !== null && hasClientRemaining) {
    effectiveRemaining = Math.min(
      serverMaxRemaining,
      Math.max(0, Math.floor(opts.clientRemainingSeconds!))
    );
  }

  const nextDeadline =
    effectiveRemaining !== null
      ? toSqliteUtc(nowMs + Math.max(0, effectiveRemaining) * 1000)
      : null;

  const nextActiveTimeSeconds =
    attempt.duration_seconds !== null && effectiveRemaining !== null
      ? Math.max(
          attempt.active_time_seconds,
          attempt.duration_seconds - effectiveRemaining
        )
      : attempt.active_time_seconds;

  await db
    .prepare(
      `UPDATE prep_attempts
       SET status = 'in_progress',
           paused_at = NULL,
           paused_remaining_seconds = NULL,
           deadline_at = ?,
           active_time_seconds = ?,
           version = version + 1,
           updated_at = ?
       WHERE id = ? AND user_id = ? AND status IN ('paused', 'in_progress')`
    )
    .bind(nextDeadline, nextActiveTimeSeconds, nowStr, attemptId, userId)
    .run();

  return queryFirst<AttemptRow>(
    db,
    `SELECT * FROM prep_attempts WHERE id = ? AND user_id = ? LIMIT 1`,
    [attemptId, userId]
  );
}

export async function discardAttempt(
  db: D1DatabaseLike,
  userId: string,
  attemptId: string
): Promise<boolean> {
  const res = await db
    .prepare(
      `UPDATE prep_attempts
       SET status = 'discarded',
           version = version + 1,
           updated_at = datetime('now')
       WHERE id = ?
         AND user_id = ?
         AND status IN ('in_progress', 'paused')`
    )
    .bind(attemptId, userId)
    .run();

  return Number(res.meta?.changes ?? 0) > 0;
}

export async function checkPracticeQuestion(
  db: D1DatabaseLike,
  userId: string,
  attemptId: string,
  attemptQuestionId: string,
  selectedOption: number,
  clientRevision: number,
  options?: { existingAttempt?: AttemptRow }
): Promise<{
  attemptQuestionId: string;
  selectedOption: number;
  correctOption: number | null;
  isCanceled: boolean;
  isCorrect: boolean | null;
  marksAwarded: number;
  explanationMar: string | null;
  explanationEn: string | null;
  explanationImageUrl: string | null;
  explanationImageAlt: string | null;
} | null> {
  const attempt =
    options?.existingAttempt ??
    (await queryFirst<AttemptRow>(
      db,
      `SELECT * FROM prep_attempts WHERE id = ? AND user_id = ? LIMIT 1`,
      [attemptId, userId]
    ));

  if (
    !attempt ||
    attempt.mode !== "practice" ||
    (attempt.status !== "in_progress" && attempt.status !== "paused")
  ) {
    return null;
  }

  // Single read fetches question, explanation, prior practice submission, and mistake status together
  const question = await queryFirst<{
    id: string;
    source_question_id: string;
    correct_option: number | null;
    is_canceled: number;
    marks_positive: number;
    marks_negative: number;
    explanation_mar: string | null;
    explanation_en: string | null;
    explanation_image_url: string | null;
    explanation_image_alt: string | null;
    is_practice_submitted: number;
    is_tracked_mistake: number;
  }>(
    db,
    `SELECT
       aq.id,
       aq.source_question_id,
       aq.correct_option,
       aq.is_canceled,
       aq.marks_positive,
       aq.marks_negative,
       q.explanation_mar,
       q.explanation_en,
       q.explanation_image_url,
       q.explanation_image_alt,
       COALESCE(a.is_practice_submitted, 0) AS is_practice_submitted,
       CASE WHEN m.question_id IS NOT NULL THEN 1 ELSE 0 END AS is_tracked_mistake
     FROM prep_attempt_questions aq
     LEFT JOIN pyq_questions q
       ON q.id = aq.source_question_id
     LEFT JOIN prep_attempt_answers a
       ON a.attempt_id = aq.attempt_id
      AND a.attempt_question_id = aq.id
     LEFT JOIN prep_mistake_items m
       ON m.user_id = ?
      AND m.question_id = aq.source_question_id
     WHERE aq.id = ? AND aq.attempt_id = ?
     LIMIT 1`,
    [userId, attemptQuestionId, attemptId]
  );

  if (!question) {
    return null;
  }

  const alreadyChecked = question.is_practice_submitted === 1;
  const isCanceled = question.is_canceled === 1;
  const isCorrect = isCanceled
    ? null
    : question.correct_option !== null && selectedOption === question.correct_option;
  const marksAwarded = isCanceled
    ? 0
    : isCorrect
      ? question.marks_positive
      : -question.marks_negative;

  const nowMs = Date.now();
  const statements: D1PreparedStatementLike[] = [
    buildAnswerUpsertStatement(
      db,
      attemptId,
      {
        attemptQuestionId,
        selectedOption,
        isVisited: true,
        isMarkedForReview: false,
        isPracticeSubmitted: true,
        clientRevision,
      },
      toSqliteUtc(nowMs)
    ),
  ];

  if (!isCanceled && !alreadyChecked && isCorrect !== null) {
    const trackedCorrectIds =
      question.is_tracked_mistake === 1
        ? new Set([question.source_question_id])
        : new Set<string>();
    const mistakeBatch = buildMistakeOutcomeStatements(
      db,
      userId,
      [
        {
          sourceQuestionId: question.source_question_id,
          attemptId,
          selectedOption,
          isCorrect: isCorrect ? 1 : 0,
        },
      ],
      trackedCorrectIds,
      nowMs
    );
    statements.push(...mistakeBatch.statements);
  }

  await runBatch(db, statements);

  return {
    attemptQuestionId: question.id,
    selectedOption,
    correctOption: question.correct_option,
    isCanceled,
    isCorrect,
    marksAwarded,
    explanationMar: question.explanation_mar ?? null,
    explanationEn: question.explanation_en ?? null,
    explanationImageUrl: question.explanation_image_url ?? null,
    explanationImageAlt: question.explanation_image_alt ?? null,
  };
}

export async function submitAttempt(
  db: D1DatabaseLike,
  userId: string,
  attemptId: string,
  options?: { autoSubmitted?: boolean; nowMs?: number }
): Promise<AttemptScoreSummary | null> {
  const data = await getAttemptWithQuestions(db, userId, attemptId);
  if (!data || data.attempt.status === "discarded") {
    return null;
  }

  const summary = scoreAttemptQuestions(
    data.questions.map((q) => ({
      questionId: q.attempt_question_id,
      subject: q.subject,
      selectedOption: q.selected_option,
      correctOption: q.correct_option,
      isCanceled: q.is_canceled === 1,
      marksPositive: q.marks_positive,
      marksNegative: q.marks_negative,
    }))
  );

  // Idempotent return if already submitted
  if (
    data.attempt.status === "submitted" ||
    data.attempt.status === "auto_submitted"
  ) {
    return summary;
  }

  const nowMs = options?.nowMs ?? Date.now();
  const nowStr = toSqliteUtc(nowMs);
  const remaining = computeRemainingSeconds(data.attempt, nowMs);
  const activeTimeSeconds =
    data.attempt.duration_seconds !== null && remaining !== null
      ? Math.max(data.attempt.active_time_seconds, data.attempt.duration_seconds - remaining)
      : data.attempt.active_time_seconds;

  const finalStatus: AttemptStatus = options?.autoSubmitted
    ? "auto_submitted"
    : "submitted";

  await db
    .prepare(
      `UPDATE prep_attempts
       SET status = ?,
           submitted_at = ?,
           deadline_at = NULL,
           paused_at = NULL,
           paused_remaining_seconds = NULL,
           active_time_seconds = ?,
           scored_questions = ?,
           canceled_questions = ?,
           answered_count = ?,
           correct_count = ?,
           incorrect_count = ?,
           unanswered_count = ?,
           marks_obtained = ?,
           marks_maximum = ?,
           accuracy_percent = ?,
           subject_summary_json = ?,
           version = version + 1,
           updated_at = ?
       WHERE id = ? AND user_id = ?`
    )
    .bind(
      finalStatus,
      nowStr,
      activeTimeSeconds,
      summary.scoredQuestions,
      summary.canceledCount,
      summary.attemptedCount,
      summary.correctCount,
      summary.incorrectCount,
      summary.unattemptedCount,
      summary.netScore,
      summary.maxScore,
      summary.accuracyPercent,
      JSON.stringify(summary.bySubject),
      nowStr,
      attemptId,
      userId
    )
    .run();

  // Populate Mistake Notebook on submit:
  // - Wrong answers: always log (and correct answers transition tracked items to 'improved').
  // - Unattempted questions: log ONLY if visited AND at least 20% of non-cancelled
  //   questions were attempted (prevents mostly-blank quick-submits from flooding Notebook).
  const nonCanceledCount = data.questions.filter((q) => q.is_canceled !== 1).length;
  const attemptedCount = data.questions.filter(
    (q) => q.is_canceled !== 1 && q.selected_option !== null
  ).length;
  const allowUnattemptedLog =
    nonCanceledCount > 0 && attemptedCount >= Math.ceil(nonCanceledCount * 0.2);

  const outcomes: MistakeOutcomeInput[] = [];
  for (const q of data.questions) {
    if (q.is_canceled === 1 || q.is_practice_submitted === 1) {
      continue;
    }

    if (q.selected_option === null) {
      if (q.is_visited === 1 && allowUnattemptedLog) {
        outcomes.push({
          sourceQuestionId: q.source_question_id,
          attemptId,
          selectedOption: null,
          isCorrect: 0,
        });
      }
      continue;
    }

    const isCorrect =
      q.correct_option !== null && q.selected_option === q.correct_option;

    outcomes.push({
      sourceQuestionId: q.source_question_id,
      attemptId,
      selectedOption: q.selected_option,
      isCorrect: isCorrect ? 1 : 0,
    });
  }

  await recordMistakeOutcomesBatch(db, userId, outcomes, nowMs);

  return summary;
}