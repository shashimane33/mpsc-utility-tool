import { describe, expect, it } from "vitest";
import {
  AllocationValidationError,
  computeWaterFillAllocation,
  selectUnseenFirstQuestions,
} from "@/features/prep/domain/customPracticeAllocator";

describe("customPracticeAllocator", () => {
  it("splits equally when all subjects have sufficient capacity", () => {
    const res = computeWaterFillAllocation(
      [
        { subject: "Polity", available: 20 },
        { subject: "History", available: 20 },
        { subject: "Economics", available: 20 },
      ],
      30
    );

    expect(res.totalAllocated).toBe(30);
    expect(res.hasShortfallSpillover).toBe(false);
    expect(res.perSubject).toEqual([
      { subject: "Economics", available: 20, allocated: 10, isCapped: false },
      { subject: "History", available: 20, allocated: 10, isCapped: false },
      { subject: "Polity", available: 20, allocated: 10, isCapped: false },
    ]);
  });

  it("distributes remainders deterministically when count is not divisible", () => {
    const res = computeWaterFillAllocation(
      [
        { subject: "Polity", available: 10 },
        { subject: "History", available: 10 },
        { subject: "Geography", available: 10 },
      ],
      10
    );

    expect(res.totalAllocated).toBe(10);
    expect(res.perSubject.map((s) => s.allocated)).toEqual([4, 3, 3]);
    expect(res.hasShortfallSpillover).toBe(false);
  });

  it("applies water-filling spillover when one subject has fewer questions than equal share", () => {
    const res = computeWaterFillAllocation(
      [
        { subject: "Polity", available: 20 },
        { subject: "History", available: 20 },
        { subject: "Science", available: 4 },
      ],
      30
    );

    expect(res.totalAllocated).toBe(30);
    expect(res.hasShortfallSpillover).toBe(true);
    expect(res.perSubject).toEqual([
      { subject: "History", available: 20, allocated: 13, isCapped: false },
      { subject: "Polity", available: 20, allocated: 13, isCapped: false },
      { subject: "Science", available: 4, allocated: 4, isCapped: true },
    ]);
  });

  it("handles cascading multi-subject shortages cleanly", () => {
    const res = computeWaterFillAllocation(
      [
        { subject: "A", available: 2 },
        { subject: "B", available: 5 },
        { subject: "C", available: 30 },
      ],
      20
    );

    expect(res.totalAllocated).toBe(20);
    expect(res.perSubject).toEqual([
      { subject: "A", available: 2, allocated: 2, isCapped: true },
      { subject: "B", available: 5, allocated: 5, isCapped: true },
      { subject: "C", available: 30, allocated: 13, isCapped: false },
    ]);
  });

  it("rejects requestedCount > totalAvailable and invalid counts", () => {
    expect(() =>
      computeWaterFillAllocation([{ subject: "Polity", available: 5 }], 6)
    ).toThrowError(AllocationValidationError);

    expect(() =>
      computeWaterFillAllocation([{ subject: "Polity", available: 5 }], 0)
    ).toThrowError(AllocationValidationError);
  });

  it("prioritizes unseen questions before falling back to seen questions", () => {
    const pool = [
      { id: "s1", isSeen: true },
      { id: "u1", isSeen: false },
      { id: "s2", isSeen: true },
      { id: "u2", isSeen: false },
    ];

    const picked2 = selectUnseenFirstQuestions(pool, 2, () => 0.5);
    expect(picked2.every((q) => !q.isSeen)).toBe(true);
    expect(picked2.map((q) => q.id).sort()).toEqual(["u1", "u2"]);

    const picked3 = selectUnseenFirstQuestions(pool, 3, () => 0.5);
    expect(picked3).toHaveLength(3);
    expect(picked3.slice(0, 2).every((q) => !q.isSeen)).toBe(true);
    expect(picked3[2]!.isSeen).toBe(true);
  });
});
