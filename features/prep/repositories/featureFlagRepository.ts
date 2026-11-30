import { queryAll, queryFirst, type D1DatabaseLike } from "@/lib/cloudflare/d1";

export type PrepFeatureKey =
  | "prep_previous_papers"
  | "prep_custom_practice"
  | "prep_my_preparation"
  | "prep_bookmarks"
  | "prep_mistake_notebook"
  | "prep_guest_sample";

export interface PrepFeatureFlagRow {
  feature_key: string;
  is_enabled: number;
  access_tier: string;
  description: string | null;
  updated_at: string;
}

export async function getPrepFeatureFlag(
  db: D1DatabaseLike,
  featureKey: PrepFeatureKey | string
): Promise<PrepFeatureFlagRow | null> {
  return queryFirst<PrepFeatureFlagRow>(
    db,
    `SELECT feature_key, is_enabled, access_tier, description, updated_at
     FROM prep_feature_flags
     WHERE feature_key = ?
     LIMIT 1`,
    [featureKey]
  );
}

export async function listPrepFeatureFlags(
  db: D1DatabaseLike
): Promise<PrepFeatureFlagRow[]> {
  return queryAll<PrepFeatureFlagRow>(
    db,
    `SELECT feature_key, is_enabled, access_tier, description, updated_at
     FROM prep_feature_flags
     ORDER BY feature_key ASC`
  );
}

export async function isPrepFeatureEnabled(
  db: D1DatabaseLike,
  featureKey: PrepFeatureKey | string
): Promise<boolean> {
  const flag = await getPrepFeatureFlag(db, featureKey);
  return flag !== null && flag.is_enabled === 1;
}

/**
 * Resolves the governing D1 feature flag for an existing attempt row.
 *
 * Why this exists:
 * - Official PYQ attempts use `prep_previous_papers`.
 * - Custom PYQ Practice attempts use `prep_custom_practice`.
 * - Study-tool Practice sessions launched from Bookmarks or Mistake Notebook
 *   persist `attempt_kind = 'custom_practice'` with `config_snapshot_json.origin`
 *   set to `'bookmarks'` or `'mistakes'`, so they remain gated by their respective
 *   study-tool flags (`prep_bookmarks` / `prep_mistake_notebook`).
 */
export function getFeatureKeyForAttempt(attempt: {
  attempt_kind: string;
  config_snapshot_json?: string | null;
}): PrepFeatureKey {
  if (attempt.attempt_kind === "guest_sample") {
    return "prep_guest_sample";
  }

  if (attempt.attempt_kind === "custom_practice") {
    if (attempt.config_snapshot_json) {
      try {
        const parsed = JSON.parse(attempt.config_snapshot_json) as {
          origin?: unknown;
        };
        if (parsed.origin === "bookmarks") {
          return "prep_bookmarks";
        }
        if (parsed.origin === "mistakes") {
          return "prep_mistake_notebook";
        }
      } catch {
        // Malformed config snapshot falls back to prep_custom_practice
      }
    }
    return "prep_custom_practice";
  }

  return "prep_previous_papers";
}