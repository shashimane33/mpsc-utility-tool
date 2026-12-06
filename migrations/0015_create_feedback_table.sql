-- 0015_create_feedback_table.sql
-- Unified feedback table for site-wide feedback and question error reports.

CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category TEXT NOT NULL CHECK (category IN ('bug', 'feature', 'question_error', 'general')),
  message TEXT NOT NULL,
  page_url TEXT NOT NULL,
  question_id TEXT,
  user_id TEXT,
  username TEXT NOT NULL DEFAULT 'unknown',
  ip_address TEXT NOT NULL DEFAULT 'unknown',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_feedback_status_created_at
  ON feedback(status, created_at);
