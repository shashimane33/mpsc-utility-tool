-- 0002_harden_pyq_bank.sql
-- Additive hardening for pyq_exams and pyq_questions.

ALTER TABLE pyq_exams
  ADD COLUMN publication_status TEXT NOT NULL DEFAULT 'draft'
  CHECK (publication_status IN ('draft', 'published', 'archived'));

ALTER TABLE pyq_exams ADD COLUMN slug TEXT;
ALTER TABLE pyq_exams ADD COLUMN seo_title TEXT;
ALTER TABLE pyq_exams ADD COLUMN seo_description TEXT;
ALTER TABLE pyq_exams ADD COLUMN published_at TEXT;
ALTER TABLE pyq_exams ADD COLUMN updated_at TEXT;

-- Backfill URL-safe slugs from existing IDs and initialize updated_at
UPDATE pyq_exams
SET
  slug = COALESCE(slug, id),
  updated_at = COALESCE(updated_at, created_at, datetime('now'));

-- Enforce unique slug across exams and index public catalogue queries
CREATE UNIQUE INDEX IF NOT EXISTS uq_pyq_exams_slug
  ON pyq_exams(slug)
  WHERE slug IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_pyq_exams_pub_catalogue
  ON pyq_exams(publication_status, exam_code, stage, exam_year);

-- Upgrade non-unique (exam_id, q_no) index to UNIQUE
DROP INDEX IF EXISTS idx_pyq_questions_exam;

CREATE UNIQUE INDEX IF NOT EXISTS uq_pyq_questions_exam_qno
  ON pyq_questions(exam_id, q_no);

-- Composite index for Custom PYQ Practice eligible pool selection
CREATE INDEX IF NOT EXISTS idx_pyq_questions_custom_pool
  ON pyq_questions(exam_id, subject, is_canceled);