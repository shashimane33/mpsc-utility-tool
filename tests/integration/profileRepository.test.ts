import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import {
  PrepProfileValidationError,
  getUserProfile,
  upsertUserProfile,
} from "@/features/prep/repositories/profileRepository";

describe("profileRepository (0007_prep_user_profiles schema)", () => {
  const userId = "profile-user-1";

  it("returns empty defaults for a new user and persists upserts with completionPercent", async () => {
    const initial = await getUserProfile(env.DB, userId);
    expect(initial).toMatchObject({
      userId,
      fullName: null,
      targetExams: [],
      attemptYear: null,
      category: null,
      age: null,
      phone: null,
      avatarKey: null,
      completionPercent: 0,
    });

    const saved = await upsertUserProfile(env.DB, userId, {
      fullName: "Snehal Patil",
      targetExams: ["combined_group_c", "combined_group_b"],
      attemptYear: 2026,
      category: "Open / General",
      age: 25,
      phone: null,
      avatarKey: "emerald",
    });

    expect(saved.fullName).toBe("Snehal Patil");
    expect(saved.targetExams).toEqual(["combined_group_c", "combined_group_b"]);
    expect(saved.attemptYear).toBe(2026);
    expect(saved.category).toBe("Open / General");
    expect(saved.age).toBe(25);
    expect(saved.phone).toBeNull();
    expect(saved.avatarKey).toBe("emerald");
    expect(saved.completionPercent).toBe(95);

    const updated = await upsertUserProfile(env.DB, userId, {
      fullName: "Snehal Patil",
      targetExams: ["combined_group_c"],
      attemptYear: 2026,
      category: "Open / General",
      age: 25,
      phone: "9999999999",
      avatarKey: "saffron",
    });
    expect(updated.completionPercent).toBe(100);
    expect(updated.missingFields).toEqual([]);
  });

  it("rejects out-of-range age and unknown target exam values", async () => {
    await expect(
      upsertUserProfile(env.DB, userId, { age: 12 })
    ).rejects.toThrow(PrepProfileValidationError);

    await expect(
      upsertUserProfile(env.DB, userId, { targetExams: ["unknown_exam"] })
    ).rejects.toThrow(PrepProfileValidationError);
  });
});
