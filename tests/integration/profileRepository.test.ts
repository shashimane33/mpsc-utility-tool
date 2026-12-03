import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import {
  PrepProfileValidationError,
  getUserProfile,
  seedUserProfileFromAuth,
  upsertUserProfile,
} from "@/features/prep/repositories/profileRepository";

describe("profileRepository (0007 + 0014 prep_user_profiles schema)", () => {
  const userId = "profile-user-1";

  it("returns empty defaults for a new user and persists upserts with completionPercent", async () => {
    const initial = await getUserProfile(env.DB, userId);
    expect(initial).toMatchObject({
      userId,
      email: null,
      fullName: null,
      targetExams: [],
      attemptYear: null,
      prepStage: null,
      district: null,
      category: null,
      age: null,
      whatsappNumber: null,
      whatsappOptIn: false,
      onboardingCompleted: false,
      completionPercent: 0,
    });

    const saved = await upsertUserProfile(env.DB, userId, {
      email: "snehal@mpsc.ai",
      fullName: "Snehal Patil",
      targetExams: ["combined_group_c", "combined_group_b"],
      attemptYear: 2026,
      prepStage: "self_study_revision",
      district: "Pune",
      category: "Open / General",
      age: 25,
      whatsappNumber: null,
      whatsappOptIn: false,
    });

    expect(saved.email).toBe("snehal@mpsc.ai");
    expect(saved.fullName).toBe("Snehal Patil");
    expect(saved.targetExams).toEqual(["combined_group_c", "combined_group_b"]);
    expect(saved.attemptYear).toBe(2026);
    expect(saved.prepStage).toBe("self_study_revision");
    expect(saved.district).toBe("Pune");
    expect(saved.category).toBe("Open / General");
    expect(saved.age).toBe(25);
    expect(saved.whatsappNumber).toBeNull();
    expect(saved.completionPercent).toBe(80);

    // Partial patch (e.g. onboarding modal or WhatsApp update) preserves existing fields
    const updated = await upsertUserProfile(env.DB, userId, {
      whatsappNumber: "+91 98765 43210",
      whatsappOptIn: true,
      onboardingCompleted: true,
    });
    expect(updated.whatsappNumber).toBe("9876543210");
    expect(updated.whatsappOptIn).toBe(true);
    expect(updated.onboardingCompleted).toBe(true);
    expect(updated.district).toBe("Pune");
    expect(updated.prepStage).toBe("self_study_revision");
    expect(updated.completionPercent).toBe(100);
    expect(updated.missingFields).toEqual([]);
  });

  it("seeds Google OAuth full_name and email once without overwriting saved edits", async () => {
    const googleUserId = "google-user-seed-1";
    await seedUserProfileFromAuth(env.DB, googleUserId, {
      email: "google.aspirant@mpsc.ai",
      fullName: "Shashikant Mane",
    });

    const seeded = await getUserProfile(env.DB, googleUserId);
    expect(seeded.email).toBe("google.aspirant@mpsc.ai");
    expect(seeded.fullName).toBe("Shashikant Mane");
    expect(seeded.completionPercent).toBe(30);
    expect(seeded.onboardingCompleted).toBe(false);

    // User edits their name; subsequent auth callback must NOT overwrite it
    await upsertUserProfile(env.DB, googleUserId, {
      fullName: "S. Mane",
    });
    await seedUserProfileFromAuth(env.DB, googleUserId, {
      email: "google.aspirant@mpsc.ai",
      fullName: "Shashikant Mane",
    });

    const afterReLogin = await getUserProfile(env.DB, googleUserId);
    expect(afterReLogin.fullName).toBe("S. Mane");
  });

  it("seeds on first getUserProfile when fallbackSeed is provided", async () => {
    const lazyUserId = "google-user-lazy-1";
    const profile = await getUserProfile(env.DB, lazyUserId, {
      email: "lazy@mpsc.ai",
      fullName: "Rutuja Joshi",
    });
    expect(profile.fullName).toBe("Rutuja Joshi");
    expect(profile.email).toBe("lazy@mpsc.ai");
    expect(profile.completionPercent).toBe(30);
    expect(profile.onboardingCompleted).toBe(false);
  });

  it("rejects out-of-range age, invalid WhatsApp, invalid prepStage, and unknown target exam values", async () => {
    await expect(
      upsertUserProfile(env.DB, userId, { age: 12 })
    ).rejects.toThrow(PrepProfileValidationError);

    await expect(
      upsertUserProfile(env.DB, userId, { targetExams: ["unknown_exam"] })
    ).rejects.toThrow(PrepProfileValidationError);

    await expect(
      upsertUserProfile(env.DB, userId, { whatsappNumber: "12345" })
    ).rejects.toThrow(PrepProfileValidationError);

    await expect(
      upsertUserProfile(env.DB, userId, { prepStage: "invalid_stage" })
    ).rejects.toThrow(PrepProfileValidationError);
  });

  it("blocks profile updates once deleted_at is set (soft-delete protection)", async () => {
    const softUserId = "profile-soft-del-1";
    await upsertUserProfile(env.DB, softUserId, {
      email: "deleted@mpsc.ai",
      fullName: "Deleted Aspirant",
    });

    await env.DB.prepare(
      `UPDATE prep_user_profiles SET deleted_at = datetime('now') WHERE user_id = ?`
    )
      .bind(softUserId)
      .run();

    const fetched = await getUserProfile(env.DB, softUserId);
    expect(fetched.deletedAt).not.toBeNull();

    await expect(
      upsertUserProfile(env.DB, softUserId, { fullName: "Attempted Edit" })
    ).rejects.toThrow(PrepProfileValidationError);
  });
});
