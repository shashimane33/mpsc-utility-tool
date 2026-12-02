/**
 * @file attemptAccess.ts
 * @description
 * Resolves authenticated user + D1 binding + attempt-kind-specific feature flag
 * for all `/api/prep/attempts/[attemptId]/*` endpoints.
 *
 * Why this exists:
 * Official papers (`prep_previous_papers`), Custom PYQ Practice (`prep_custom_practice`),
 * Bookmark drills (`prep_bookmarks`), Mistake Notebook retries (`prep_mistake_notebook`),
 * and Guest Samples (`prep_guest_sample`) all share the unified `prep_attempts` runner.
 * Checking the feature flag *after* verifying ownership and resolving the attempt's
 * governing flag prevents one disabled module from breaking another, while still
 * failing closed on unauthenticated or disabled requests.
 */

import {
  PrepHttpError,
  requireAuthenticatedPrepContext,
  requirePrepFeature,
  type PrepUserIdentity,
} from "@/features/prep/server/authGuard";
import {
  getAttemptRowByUser,
  type AttemptRow,
} from "@/features/prep/repositories/attemptRepository";
import { getFeatureKeyForAttempt } from "@/features/prep/repositories/featureFlagRepository";
import type { D1DatabaseLike } from "@/lib/cloudflare/d1";

export async function requireAttemptFeatureContext(attemptId: string): Promise<{
  user: PrepUserIdentity;
  db: D1DatabaseLike;
  attempt: AttemptRow;
}> {
  const { user, db } = await requireAuthenticatedPrepContext();
  const attempt = await getAttemptRowByUser(db, user.id, attemptId);
  if (!attempt) {
    throw new PrepHttpError(404, "ATTEMPT_NOT_FOUND", "Attempt not found.");
  }

  const featureKey = getFeatureKeyForAttempt(attempt);
  await requirePrepFeature(db, featureKey);

  return { user, db, attempt };
}
