-- =============================================================================
-- MPSC.ai Manual User Deletion & Soft-Delete Runbook (Cloudflare D1 + Supabase)
-- =============================================================================
-- Do NOT execute this entire file directly with wrangler d1 execute!
-- Copy the specific section you need and replace the example email / user_id.
--
-- How to run a single command against D1:
--   QA (`marvel-qa`):
--     npx wrangler d1 execute DB --remote --env qa --command="..."
--   Production (`marvel`):
--     npx wrangler d1 execute DB --remote --env production --command="..."
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 0. LOOKUP: Find a user's `user_id` (Supabase Auth UUID) & data counts
-- -----------------------------------------------------------------------------
-- Example: find by email
SELECT user_id, email, full_name, onboarding_completed, created_at, deleted_at
FROM prep_user_profiles
WHERE email = 'aspirant@example.com';

-- Example: inspect all data owned by a specific user_id
SELECT
  (SELECT COUNT(*) FROM prep_attempts       WHERE user_id = '11111111-2222-3333-4444-555555555555') AS attempts,
  (SELECT COUNT(*) FROM prep_bookmarks      WHERE user_id = '11111111-2222-3333-4444-555555555555') AS bookmarks,
  (SELECT COUNT(*) FROM prep_mistake_items  WHERE user_id = '11111111-2222-3333-4444-555555555555') AS mistake_items,
  (SELECT COUNT(*) FROM prep_mistake_events WHERE user_id = '11111111-2222-3333-4444-555555555555') AS mistake_events;


-- -----------------------------------------------------------------------------
-- A. SOFT DELETE (Recommended — preserves user_id for 30-day grace / cron purge)
-- -----------------------------------------------------------------------------
-- Step 1 (Supabase Auth):
--   In Supabase Dashboard -> Authentication -> Users -> locate the user ->
--   either "Ban user" (reversible during grace period) or "Delete user".
--
-- Step 2 (D1): Mark the user profile as soft-deleted.
--   By user_id (example):
UPDATE prep_user_profiles
SET deleted_at = datetime('now'),
    updated_at = datetime('now')
WHERE user_id = '11111111-2222-3333-4444-555555555555'
  AND deleted_at IS NULL;

--   Or by email (example):
UPDATE prep_user_profiles
SET deleted_at = datetime('now'),
    updated_at = datetime('now')
WHERE email = 'aspirant@example.com'
  AND deleted_at IS NULL;

-- Example Wrangler CLI command (QA):
--   npx wrangler d1 execute DB --remote --env qa --command="UPDATE prep_user_profiles SET deleted_at = datetime('now'), updated_at = datetime('now') WHERE email = 'aspirant@example.com' AND deleted_at IS NULL;"

-- List all currently soft-deleted users:
SELECT user_id, email, full_name, deleted_at
FROM prep_user_profiles
WHERE deleted_at IS NOT NULL
ORDER BY deleted_at DESC;


-- -----------------------------------------------------------------------------
-- B. RESTORE / UNDO SOFT DELETE (If user was only banned in Supabase Auth)
-- -----------------------------------------------------------------------------
-- Step 1: Unban user in Supabase Dashboard -> Authentication -> Users.
-- Step 2: Clear deleted_at in D1:
UPDATE prep_user_profiles
SET deleted_at = NULL,
    updated_at = datetime('now')
WHERE user_id = '11111111-2222-3333-4444-555555555555';


-- -----------------------------------------------------------------------------
-- C. HARD DELETE SINGLE USER + ALL HISTORY (Irreversible — D1 + Supabase)
-- -----------------------------------------------------------------------------
-- Step 1 (Supabase Auth):
--   Delete the user from Supabase Dashboard -> Authentication -> Users.
--
-- Step 2 (D1): Delete all child & parent rows for that `user_id` in order.
--   (Deleting attempt answers/questions explicitly ensures cleanup even if
--    PRAGMA foreign_keys is off on a connection.)
--   Replace '11111111-2222-3333-4444-555555555555' with the real user_id:

DELETE FROM prep_attempt_answers
WHERE attempt_id IN (
  SELECT id FROM prep_attempts WHERE user_id = '11111111-2222-3333-4444-555555555555'
);

DELETE FROM prep_attempt_questions
WHERE attempt_id IN (
  SELECT id FROM prep_attempts WHERE user_id = '11111111-2222-3333-4444-555555555555'
);

DELETE FROM prep_mistake_events
WHERE user_id = '11111111-2222-3333-4444-555555555555';

DELETE FROM prep_mistake_items
WHERE user_id = '11111111-2222-3333-4444-555555555555';

DELETE FROM prep_bookmarks
WHERE user_id = '11111111-2222-3333-4444-555555555555';

DELETE FROM prep_attempts
WHERE user_id = '11111111-2222-3333-4444-555555555555';

DELETE FROM prep_user_profiles
WHERE user_id = '11111111-2222-3333-4444-555555555555';

-- Verify zero remaining rows for that user_id:
SELECT
  (SELECT COUNT(*) FROM prep_user_profiles  WHERE user_id = '11111111-2222-3333-4444-555555555555') AS profiles,
  (SELECT COUNT(*) FROM prep_attempts       WHERE user_id = '11111111-2222-3333-4444-555555555555') AS attempts,
  (SELECT COUNT(*) FROM prep_bookmarks      WHERE user_id = '11111111-2222-3333-4444-555555555555') AS bookmarks,
  (SELECT COUNT(*) FROM prep_mistake_items  WHERE user_id = '11111111-2222-3333-4444-555555555555') AS mistake_items,
  (SELECT COUNT(*) FROM prep_mistake_events WHERE user_id = '11111111-2222-3333-4444-555555555555') AS mistake_events;


-- -----------------------------------------------------------------------------
-- D. FUTURE SCHEDULED CRON PURGE (30-Day Grace Window)
-- -----------------------------------------------------------------------------
-- Use these statements inside a Cloudflare Worker Scheduled Cron job
-- (e.g. `0 3 * * *`) to permanently purge soft-deleted accounts older than 30 days:

DELETE FROM prep_attempt_answers
WHERE attempt_id IN (
  SELECT a.id
  FROM prep_attempts a
  INNER JOIN prep_user_profiles p ON p.user_id = a.user_id
  WHERE p.deleted_at IS NOT NULL
    AND p.deleted_at < datetime('now', '-30 days')
);

DELETE FROM prep_attempt_questions
WHERE attempt_id IN (
  SELECT a.id
  FROM prep_attempts a
  INNER JOIN prep_user_profiles p ON p.user_id = a.user_id
  WHERE p.deleted_at IS NOT NULL
    AND p.deleted_at < datetime('now', '-30 days')
);

DELETE FROM prep_mistake_events
WHERE user_id IN (
  SELECT user_id FROM prep_user_profiles
  WHERE deleted_at IS NOT NULL AND deleted_at < datetime('now', '-30 days')
);

DELETE FROM prep_mistake_items
WHERE user_id IN (
  SELECT user_id FROM prep_user_profiles
  WHERE deleted_at IS NOT NULL AND deleted_at < datetime('now', '-30 days')
);

DELETE FROM prep_bookmarks
WHERE user_id IN (
  SELECT user_id FROM prep_user_profiles
  WHERE deleted_at IS NOT NULL AND deleted_at < datetime('now', '-30 days')
);

DELETE FROM prep_attempts
WHERE user_id IN (
  SELECT user_id FROM prep_user_profiles
  WHERE deleted_at IS NOT NULL AND deleted_at < datetime('now', '-30 days')
);

DELETE FROM prep_user_profiles
WHERE deleted_at IS NOT NULL
  AND deleted_at < datetime('now', '-30 days');
