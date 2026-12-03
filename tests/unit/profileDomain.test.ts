import { describe, expect, it } from "vitest";
import {
  ATTEMPT_YEAR_OPTIONS,
  MAHARASHTRA_DISTRICTS,
  PREP_STAGE_OPTIONS,
  TARGET_EXAM_OPTIONS,
  computeProfileCompletion,
  extractGoogleProfileMetadata,
  getInitials,
  isValidIndianWhatsApp,
  normalizeIndianWhatsAppInput,
} from "@/features/prep/domain/profile";

describe("profile domain helpers", () => {
  it("exposes the 5 expected MPSC target exam options, attempt years, prep stages, and districts", () => {
    expect(TARGET_EXAM_OPTIONS.map((o) => o.value)).toEqual([
      "combined_group_c",
      "combined_group_b",
      "rajyaseva",
      "technical_services",
      "forest_services",
    ]);
    expect(ATTEMPT_YEAR_OPTIONS).toEqual([2026, 2027, 2028]);
    expect(PREP_STAGE_OPTIONS).toHaveLength(4);
    expect(MAHARASHTRA_DISTRICTS).toContain("Pune");
    expect(MAHARASHTRA_DISTRICTS).toContain("Chhatrapati Sambhajinagar");
  });

  it("computes 0% and all missing fields for empty profile", () => {
    const res = computeProfileCompletion({});
    expect(res.percent).toBe(0);
    expect(res.missingFields).toEqual([
      "full_name",
      "target_exams",
      "attempt_year",
      "prep_stage",
      "whatsapp_number",
    ]);
  });

  it("weights full_name (30), target_exams (30), attempt_year (10), prep_stage (10), whatsapp_number (20)", () => {
    expect(
      computeProfileCompletion({ fullName: "  Aarav  " }).percent
    ).toBe(30);
    expect(
      computeProfileCompletion({
        fullName: "Aarav",
        targetExams: ["combined_group_c"],
      }).percent
    ).toBe(60);
    expect(
      computeProfileCompletion({
        fullName: "Aarav",
        targetExams: ["combined_group_c", "rajyaseva"],
        attemptYear: 2026,
        prepStage: "self_study_revision",
      }).percent
    ).toBe(80);
    expect(
      computeProfileCompletion({
        fullName: "Aarav",
        targetExams: ["combined_group_c"],
        attemptYear: 2026,
        prepStage: "beginner",
        whatsappNumber: "9876543210",
      })
    ).toEqual({ percent: 100, missingFields: [] });
  });

  it("extracts Google OAuth metadata with fallback chain", () => {
    const meta = extractGoogleProfileMetadata({
      email: "shashi@mpsc.ai",
      created_at: "2026-12-01T10:00:00Z",
      app_metadata: { provider: "google" },
      user_metadata: {
        name: "Shashikant Mane",
        avatar_url: "https://lh3.googleusercontent.com/a/avatar",
      },
      identities: [
        {
          provider: "google",
          identity_data: { full_name: "Shashikant Mane Identity" },
        },
      ],
    });
    expect(meta).toEqual({
      email: "shashi@mpsc.ai",
      fullName: "Shashikant Mane",
      avatarUrl: "https://lh3.googleusercontent.com/a/avatar",
      provider: "google",
      memberSince: "Dec 2026",
    });

    const fromIdentityOnly = extractGoogleProfileMetadata({
      email: "user@mpsc.ai",
      user_metadata: {},
      identities: [
        {
          provider: "google",
          identity_data: { full_name: "Identity Name" },
        },
      ],
    });
    expect(fromIdentityOnly.fullName).toBe("Identity Name");
    expect(fromIdentityOnly.provider).toBe("google");
  });

  it("normalizes and validates 10-digit Indian WhatsApp numbers", () => {
    expect(normalizeIndianWhatsAppInput("+91 98765-43210")).toBe("9876543210");
    expect(normalizeIndianWhatsAppInput("09876543210")).toBe("9876543210");
    expect(isValidIndianWhatsApp("9876543210")).toBe(true);
    expect(isValidIndianWhatsApp("98765")).toBe(false);
  });

  it("derives crisp 2-char initials from fullName or email", () => {
    expect(getInitials("Aarav Deshmukh", "a@mpsc.ai")).toBe("AD");
    expect(getInitials(null, "aspirant@mpsc.ai")).toBe("AS");
    expect(getInitials("  ", null)).toBe("M");
  });
});
