import { describe, expect, it } from "vitest";
import { getFeatureKeyForAttempt } from "@/features/prep/repositories/featureFlagRepository";

describe("getFeatureKeyForAttempt", () => {
  it("maps official_paper attempts to prep_previous_papers", () => {
    expect(
      getFeatureKeyForAttempt({
        attempt_kind: "official_paper",
        config_snapshot_json: null,
      })
    ).toBe("prep_previous_papers");
  });

  it("maps guest_sample attempts to prep_guest_sample", () => {
    expect(
      getFeatureKeyForAttempt({
        attempt_kind: "guest_sample",
        config_snapshot_json: null,
      })
    ).toBe("prep_guest_sample");
  });

  it("maps custom_practice attempts by origin in config_snapshot_json", () => {
    expect(
      getFeatureKeyForAttempt({
        attempt_kind: "custom_practice",
        config_snapshot_json: JSON.stringify({ origin: "bookmarks" }),
      })
    ).toBe("prep_bookmarks");

    expect(
      getFeatureKeyForAttempt({
        attempt_kind: "custom_practice",
        config_snapshot_json: JSON.stringify({ origin: "mistakes" }),
      })
    ).toBe("prep_mistake_notebook");

    expect(
      getFeatureKeyForAttempt({
        attempt_kind: "custom_practice",
        config_snapshot_json: JSON.stringify({ subjects: ["Polity"] }),
      })
    ).toBe("prep_custom_practice");
  });

  it("falls back to prep_custom_practice when config_snapshot_json is malformed", () => {
    expect(
      getFeatureKeyForAttempt({
        attempt_kind: "custom_practice",
        config_snapshot_json: "{bad-json",
      })
    ).toBe("prep_custom_practice");
  });
});
