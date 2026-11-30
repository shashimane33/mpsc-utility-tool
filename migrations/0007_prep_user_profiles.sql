-- 0007_prep_user_profiles.sql
-- Lightweight user profile for personalization and avatar completion ring.

CREATE TABLE IF NOT EXISTS prep_user_profiles (
  user_id TEXT PRIMARY KEY,
  full_name TEXT,
  target_exams_json TEXT NOT NULL DEFAULT '[]',
  attempt_year INTEGER,
  category TEXT,
  age INTEGER CHECK (age IS NULL OR (age >= 15 AND age <= 65)),
  phone TEXT,
  avatar_key TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
