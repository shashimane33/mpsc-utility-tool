-- 0016_add_pyq_explanation_columns.sql
-- Additive explanation columns on pyq_questions (expand-and-contract).
-- Preserves legacy `explanation` column so live Workers are unaffected.

ALTER TABLE pyq_questions ADD COLUMN explanation_mar TEXT;
ALTER TABLE pyq_questions ADD COLUMN explanation_en TEXT;
ALTER TABLE pyq_questions ADD COLUMN explanation_image_url TEXT;
ALTER TABLE pyq_questions ADD COLUMN explanation_image_alt TEXT;
