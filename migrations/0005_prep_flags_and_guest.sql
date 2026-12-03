-- 0005_prep_flags_and_guest.sql
-- Server-enforced feature flags and fixed curated guest sample configuration.

CREATE TABLE IF NOT EXISTS prep_feature_flags (
  feature_key TEXT PRIMARY KEY,
  is_enabled INTEGER NOT NULL DEFAULT 1 CHECK (is_enabled IN (0, 1)),
  access_tier TEXT NOT NULL DEFAULT 'free'
    CHECK (access_tier IN ('free', 'premium')),
  description TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS prep_guest_sample_questions (
  display_order INTEGER PRIMARY KEY CHECK (display_order >= 1),
  question_id TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),

  FOREIGN KEY (question_id) REFERENCES pyq_questions(id) ON DELETE RESTRICT
);