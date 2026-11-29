import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import {
  isPrepFeatureEnabled,
  listPrepFeatureFlags,
} from "@/features/prep/repositories/featureFlagRepository";
import { PrepHttpError, requirePrepFeature } from "@/features/prep/server/authGuard";

describe("prep_feature_flags repository & guard", () => {
  it("reads seeded launch flags and allows enabled features", async () => {
    const flags = await listPrepFeatureFlags(env.DB);
    expect(flags.length).toBeGreaterThanOrEqual(6);
    expect(await isPrepFeatureEnabled(env.DB, "prep_previous_papers")).toBe(true);
    await expect(
      requirePrepFeature(env.DB, "prep_previous_papers")
    ).resolves.toBeUndefined();
  });

  it("blocks disabled or unknown feature keys with 403 PrepHttpError", async () => {
    await env.DB.prepare(
      `INSERT OR REPLACE INTO prep_feature_flags (feature_key, is_enabled, access_tier, description)
       VALUES ('prep_test_disabled', 0, 'free', 'Disabled test flag')`
    ).run();

    expect(await isPrepFeatureEnabled(env.DB, "prep_test_disabled")).toBe(false);
    await expect(
      requirePrepFeature(env.DB, "prep_test_disabled")
    ).rejects.toMatchObject({
      status: 403,
      code: "FEATURE_DISABLED",
    } satisfies Partial<PrepHttpError>);

    await expect(
      requirePrepFeature(env.DB, "non_existent_flag")
    ).rejects.toMatchObject({
      status: 403,
      code: "FEATURE_DISABLED",
    } satisfies Partial<PrepHttpError>);
  });
});