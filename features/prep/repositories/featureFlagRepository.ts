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