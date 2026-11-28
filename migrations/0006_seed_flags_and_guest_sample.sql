-- 0006_seed_flags_and_guest_sample.sql
-- Seed initial free-tier feature flags and fixed 25-question balanced guest sample.

INSERT OR IGNORE INTO prep_feature_flags (feature_key, is_enabled, access_tier, description)
VALUES
  ('prep_previous_papers', 1, 'free', 'Official Previous Year Papers in Exam and Practice modes'),
  ('prep_custom_practice', 1, 'free', 'Custom PYQ Practice builder with equal subject distribution'),
  ('prep_my_preparation', 1, 'free', 'My Preparation dashboard, attempt history, and subject analytics'),
  ('prep_bookmarks', 1, 'free', 'Save and practice bookmarked questions'),
  ('prep_mistake_notebook', 1, 'free', 'Mistake Notebook tracking needs-practice and improved history'),
  ('prep_guest_sample', 1, 'free', 'Fixed 25-question guest sample from Group C Prelims 2018');

WITH ranked_pool AS (
  SELECT
    id AS question_id,
    subject,
    q_no,
    ROW_NUMBER() OVER (PARTITION BY subject ORDER BY q_no ASC) AS subject_rank
  FROM pyq_questions
  WHERE exam_id = 'mpsc-group-c-prelims-2018'
    AND is_canceled = 0
),
selected_25 AS (
  SELECT
    question_id,
    q_no
  FROM ranked_pool
  ORDER BY subject_rank ASC, subject ASC, q_no ASC
  LIMIT 25
),
ordered_sample AS (
  SELECT
    ROW_NUMBER() OVER (ORDER BY q_no ASC) AS display_order,
    question_id
  FROM selected_25
)
INSERT OR IGNORE INTO prep_guest_sample_questions (display_order, question_id)
SELECT display_order, question_id
FROM ordered_sample;