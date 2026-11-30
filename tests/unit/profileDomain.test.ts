import { describe, expect, it } from "vitest";
import {
  TARGET_EXAM_OPTIONS,
  computeProfileCompletion,
  getInitials,
} from "@/features/prep/domain/profile";

describe("profile domain helpers", () => {
  it("exposes the 5 expected MPSC target exam options", () => {
    expect(TARGET_EXAM_OPTIONS.map((o) => o.value)).toEqual([
      "combined_group_c",
      "combined_group_b",
      "rajyaseva",
      "technical_services",
      "forest_services",
    ]);
  });

  it("computes 0% and all missing fields for empty profile", () => {
    const res = computeProfileCompletion({});
    expect(res.percent).toBe(0);
    expect(res.missingFields).toEqual([
      "full_name",
      "target_exams",
      "attempt_year",
      "category",
      "age",
      "phone",
    ]);
  });

  it("weights full_name (30), target_exams (30), attempt_year (15), category (10), age (10), phone (5)", () => {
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
        category: "Open / General",
        age: 24,
      }).percent
    ).toBe(95);
    expect(
      computeProfileCompletion({
        fullName: "Aarav",
        targetExams: ["combined_group_c"],
        attemptYear: 2026,
        category: "OBC",
        age: 24,
        phone: "9876543210",
      })
    ).toEqual({ percent: 100, missingFields: [] });
  });

  it("derives crisp 2-char initials from fullName or email", () => {
    expect(getInitials("Aarav Deshmukh", "a@mpsc.ai")).toBe("AD");
    expect(getInitials(null, "aspirant@mpsc.ai")).toBe("AS");
    expect(getInitials("  ", null)).toBe("M");
  });
});
