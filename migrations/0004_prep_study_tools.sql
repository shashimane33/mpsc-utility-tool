-- 0004_prep_study_tools.sql
-- Bookmarks and Mistake Notebook (event history + current item state).

CREATE TABLE IF NOT EXISTS prep_bookmarks (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),

  FOREIGN KEY (question_id) REFERENCES pyq_questions(id) ON DELETE CASCADE,
  UNIQUE(user_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_prep_bookmarks_user
  ON prep_bookmarks(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS prep_mistake_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  attempt_id TEXT NOT NULL,
  selected_option INTEGER CHECK (selected_option IS NULL OR selected_option >= 1),
  is_correct INTEGER NOT NULL CHECK (is_correct IN (0, 1)),
  occurred_at TEXT NOT NULL DEFAULT (datetime('now')),

  FOREIGN KEY (attempt_id) REFERENCES prep_attempts(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_prep_mistake_events_user_q
  ON prep_mistake_events(user_id, question_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS prep_mistake_items (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'needs_practice'
    CHECK (status IN ('needs_practice', 'improved')),
  wrong_count INTEGER NOT NULL DEFAULT 1,
  last_wrong_at TEXT,
  last_correct_at TEXT,
  last_attempt_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),

  FOREIGN KEY (last_attempt_id) REFERENCES prep_attempts(id) ON DELETE SET NULL,
  UNIQUE(user_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_prep_mistake_items_user_status
  ON prep_mistake_items(user_id, status, updated_at DESC);