-- 0001_baseline_existing_tables.sql
-- Safe baseline matching existing production/QA schema.
-- No-op on existing DBs; initializes fresh local/CI/Vitest DBs identically.

CREATE TABLE IF NOT EXISTS typing_passages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  language TEXT NOT NULL,
  difficulty TEXT,
  passage TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pyq_exams (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  exam_code TEXT NOT NULL,
  stage TEXT NOT NULL,
  exam_year INTEGER NOT NULL,
  question_paper_code TEXT,
  advt_no TEXT,
  conducted_date TEXT,
  subject_paper TEXT NOT NULL,
  total_questions INTEGER DEFAULT 100,
  duration_minutes INTEGER DEFAULT 60,
  marks_positive_default REAL DEFAULT 1.0,
  marks_negative_default REAL DEFAULT 0.25,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pyq_questions (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL,
  q_no INTEGER NOT NULL,
  subject TEXT NOT NULL,
  topic TEXT,
  marks_positive REAL DEFAULT 1.0,
  marks_negative REAL DEFAULT 0.25,
  has_image INTEGER DEFAULT 0,
  image_url TEXT,
  image_description TEXT,
  marathi_json TEXT NOT NULL,
  english_json TEXT NOT NULL,
  correct_option INTEGER,
  is_canceled INTEGER DEFAULT 0,
  explanation TEXT,
  FOREIGN KEY (exam_id) REFERENCES pyq_exams(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_pyq_exams_filter
  ON pyq_exams(exam_code, stage, exam_year);

CREATE INDEX IF NOT EXISTS idx_pyq_questions_exam
  ON pyq_questions(exam_id, q_no);

CREATE INDEX IF NOT EXISTS idx_pyq_questions_subject
  ON pyq_questions(subject);