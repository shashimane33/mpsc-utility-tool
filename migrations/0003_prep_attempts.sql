-- 0003_prep_attempts.sql
-- Attempt lifecycle, immutable question snapshots, and per-question answer state.

CREATE TABLE IF NOT EXISTS prep_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  attempt_kind TEXT NOT NULL
    CHECK (attempt_kind IN ('official_paper', 'custom_practice', 'guest_sample')),
  mode TEXT NOT NULL
    CHECK (mode IN ('exam', 'practice')),
  source_exam_id TEXT,
  status TEXT NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'paused', 'submitted', 'auto_submitted', 'discarded')),
  language TEXT NOT NULL DEFAULT 'mr'
    CHECK (language IN ('mr', 'en')),

  -- Server-authoritative timer & pause state
  duration_seconds INTEGER,
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  deadline_at TEXT,
  paused_at TEXT,
  paused_remaining_seconds INTEGER,
  submitted_at TEXT,
  active_time_seconds INTEGER NOT NULL DEFAULT 0,

  -- Persisted aggregate results (populated on submit)
  total_questions INTEGER NOT NULL DEFAULT 0,
  scored_questions INTEGER NOT NULL DEFAULT 0,
  canceled_questions INTEGER NOT NULL DEFAULT 0,
  answered_count INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  incorrect_count INTEGER NOT NULL DEFAULT 0,
  unanswered_count INTEGER NOT NULL DEFAULT 0,
  marks_obtained REAL,
  marks_maximum REAL,
  accuracy_percent REAL,
  subject_summary_json TEXT,
  config_snapshot_json TEXT,

  -- Optimistic concurrency control for multi-tab safety
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),

  FOREIGN KEY (source_exam_id) REFERENCES pyq_exams(id) ON DELETE RESTRICT
);

-- Enforce one unfinished official-paper attempt per user, exam, and mode
CREATE UNIQUE INDEX IF NOT EXISTS uq_prep_attempts_active_official
  ON prep_attempts(user_id, source_exam_id, mode)
  WHERE attempt_kind = 'official_paper'
    AND status IN ('in_progress', 'paused')
    AND source_exam_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_prep_attempts_user_history
  ON prep_attempts(user_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_prep_attempts_user_exam
  ON prep_attempts(user_id, source_exam_id, attempt_kind, status);

CREATE TABLE IF NOT EXISTS prep_attempt_questions (
  id TEXT PRIMARY KEY,
  attempt_id TEXT NOT NULL,
  source_question_id TEXT NOT NULL,
  source_exam_id TEXT NOT NULL,
  original_q_no INTEGER NOT NULL,
  display_order INTEGER NOT NULL CHECK (display_order >= 1),
  subject TEXT NOT NULL,
  topic TEXT,
  marks_positive REAL NOT NULL,
  marks_negative REAL NOT NULL,
  has_image INTEGER NOT NULL DEFAULT 0 CHECK (has_image IN (0, 1)),
  image_url TEXT,
  image_description TEXT,
  marathi_json TEXT NOT NULL,
  english_json TEXT NOT NULL,
  correct_option INTEGER CHECK (correct_option IS NULL OR correct_option >= 1),
  is_canceled INTEGER NOT NULL DEFAULT 0 CHECK (is_canceled IN (0, 1)),

  FOREIGN KEY (attempt_id) REFERENCES prep_attempts(id) ON DELETE CASCADE,
  UNIQUE(attempt_id, source_question_id),
  UNIQUE(attempt_id, display_order)
);

CREATE INDEX IF NOT EXISTS idx_prep_attempt_questions_attempt
  ON prep_attempt_questions(attempt_id, display_order);

CREATE TABLE IF NOT EXISTS prep_attempt_answers (
  id TEXT PRIMARY KEY,
  attempt_id TEXT NOT NULL,
  attempt_question_id TEXT NOT NULL,
  selected_option INTEGER CHECK (selected_option IS NULL OR selected_option >= 1),
  is_visited INTEGER NOT NULL DEFAULT 0 CHECK (is_visited IN (0, 1)),
  first_visited_at TEXT,
  is_marked_for_review INTEGER NOT NULL DEFAULT 0 CHECK (is_marked_for_review IN (0, 1)),
  is_practice_submitted INTEGER NOT NULL DEFAULT 0 CHECK (is_practice_submitted IN (0, 1)),
  client_revision INTEGER NOT NULL DEFAULT 0,
  idempotency_key TEXT,
  saved_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),

  FOREIGN KEY (attempt_id) REFERENCES prep_attempts(id) ON DELETE CASCADE,
  FOREIGN KEY (attempt_question_id) REFERENCES prep_attempt_questions(id) ON DELETE CASCADE,
  UNIQUE(attempt_id, attempt_question_id)
);

CREATE INDEX IF NOT EXISTS idx_prep_attempt_answers_attempt
  ON prep_attempt_answers(attempt_id);